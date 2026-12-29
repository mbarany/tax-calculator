# Decisions log

Choices behind `docs/spec.md`, newest first. Research files are under `research/`.

## Open questions

- **New York State tax as a fixed percent of pay (Flat percent).** No official New York source names an employee-chosen percent of pay as a withholding method; another method needs the Tax Department's permission "in special situations" (`research/40`). Since 2026-12-17 the option is a visible switch per person and nothing has to be typed (Flat percent 8). Open: whether a given employer has that permission, what pay the payroll applies the percent to (with this year's percent and tax typed, the smaller of two readings; without them, pay after the amounts taken out before tax, as New York's tables use), how such a payroll figures a Yonkers resident's amount, and a percent changed during the year (`docs/spec.md` 22.10).
- **State allowances and the rate letter (State allowances).** `research/39` leaves open what an NJ-W4 line 4 allowance may stand for and how a couple divides them (the first to settle), whether New York's nonwage reduction applies to a nonresident's investment income, whether credits the worksheet does not list count on line 14, lines 7, 9 and 17, one allowance more with a small line 3 extra, exempt certificates, the NJ-W4 chart at a New York home and its two wage readings, the worksheet for a nonresident, and splitting a couple's count when the higher-paid job reaches zero withholding (`docs/spec.md` 21.9 items 14 to 24). Each takes the cautious default: the lower count or no letter.
- **Federal Step 3 above the printed amount (Near zero).** `research/38` leaves open whether Step 3 may offset Additional Medicare taken out but not owed, whether the 31.3402(m)-1(e)(1) cap applies to credits other than the child tax credit, and whether the Estimator's "$0 refund" method is stated for next year's form (`docs/spec.md` 21.9 items 9 to 12). The page keeps the extra Medicare as a refund, counts only the child tax credit and credit for other dependents, and uses the balance only as a ceiling.
- **New York 2026 donations and the federal 0.5% floor.** Default: floor not applied (`ny2026CharityUsesFederalFloor: false`), based on Tax Law 615(a) and IT-196 line 16 copying federal Schedule A line 11. Unconfirmed: New York has published no 2026 forms (`research/05`). The outside tools split on it for 2026 (`research/26` section 6, class C).
- **New York 2026 forms not yet published.** The 2026 IT-203-I, IT-201, IT-196, IT-213, IT-216, IT-112-R, Y-203-I and the 2026 tax tables returned "not found" on 2026-12-09 and 2026-12-10 (`docs/sources.md` "Checked and not published"). The calculation uses enacted law and withholding publications and marks the result provisional. Per `tests/audit/parameter-audit-2026-12-10.md`, four joint 2026 values are confirmed: the first worksheet (5.40%, taxable income 161,550 or less; IT-2105-I 2026), the standard deduction 16,050, the IT-196 line 46 and 47 bands (statute), and the household credit table (statute). Still unconfirmed: the tax table limit and method (65,000, no 2026 table; single, separate and head of household tables emulated with the 2026 published schedule bases, entry 8 of the filing statuses), the 2026 Empire State child credit worksheet, the 2026 care credit (Homes 5, 6) and IT-112-R.
- **New York 2026 IT-196 line 40 threshold.** Not published; the 2025 values are reused (340,700 single, 374,800 head of household, 204,400 separate, 408,850 joint) (filing statuses entry 10). OpenTaxSolver indexes it for 2026 and the calculator does not (`research/26` section 6, class C; 27 households excluded from the tool comparison for this reason).
- **New York City and Yonkers 2026 values.** Provisional: city rates by statute, other city values assumed equal to 2025 (Homes 16), elimination thresholds derived from CPI (Homes 17), Yonkers rates from the 2026 withholding publication (Homes 19). Replace when the 2026 IT-201-I, IT-216-I, IT-270 and Y-203-I are posted.
- **Federal 2026 itemized limitation rate: 5.4% or 2/37.** The calculator follows the IRS draft worksheet (5.4%); one outside tool uses 2/37 of the excess. Differences of 1 to 4 dollars on 30 rows of the 2026 tool comparison (`research/26` section 6, class C). Recheck with the final 2026 Schedule A instructions.
- **Yonkers-taxed income on Schedule NJ-COJ: before or after the Y-203 exclusion.** The calculator measures it before the exclusion (Homes 11). GIT-3W measures income "before deducting personal exemptions", and the exclusion works like one; no official text settles it. Only Yonkers wages of 30,000 or less are affected: at a Yonkers salary of 28,000 the two readings move 1,000 of wages between the two schedules and give the same total credit of 3,817 (`research/28` Part 3 and Observation 3).
- **Yonkers cap on a joint return.** The calculator caps the return's total earnings tax at the return's resident surcharge (Homes 9). Y-203-I applies the limit per person's Form Y-203, and no official example covers a couple. Matters only when the cap binds (low New York tax).
- **Yonkers cap for a New Jersey resident: the resident credit.** The resident basis sets IT-201 line 41 to 0 (Homes 10). A fuller reading would build an IT-112-R for the resident basis, which lowers the cap: `research/23` household (d) has a cap of 1,097 with line 41 = 0 and 769 with the credit (neither binds on its 400 of tax).
- **2026 alternative minimum tax and the itemized limitation.** The calculator follows the statute (IRC 56(b)(1)(E)) and leaves the limitation out of alternative minimum taxable income; the IRS draft 2026 Form 6251 has no line for it (2026-12-10 entry "Alternative minimum tax leaves out the 2026 itemized limitation"). Recheck when the final 2026 Form 6251 and its instructions are posted (irs.gov/pub/irs-pdf/f6251.pdf, i6251.pdf), and read the Joint Committee on Taxation general explanation (JCS-1-26) if it becomes reachable. If the final form keeps the limitation in, set `amtRemovesItemizedLimitation` to false or record a dispute.
- **2026 federal amounts from IRS draft forms.** The separate-return SALT worksheet amounts, the 2026 Form 2441 non-joint percentage table, the 2026 itemized limitation starts, the separate AMT add-back (640,200, 50%) and 28% amounts, and the Form 8959 and 8960 2026 thresholds come from draft forms (filing statuses entry 15). Recheck when the final forms are published.
- **Withholding helper: 2026 penalty forms not published.** The 2026 Form 2210 is posted only as an early release draft, its 2026 instructions are not posted, and the 2026 IT-2105.9 and IT-2105.9-I return 404 (2026-12-13, `research/32` section 1). The 2026 federal and New York safe-harbour values (90%, $1,000; 90%, $300 per tax) are provisional and flagged (Helper 18). Recheck at https://www.irs.gov/pub/irs-prior/i2210--2026.pdf and https://www.tax.ny.gov/pdf/2026/inc/it2105_9i_2026.pdf.
- **Withholding helper: items `research/31` section 5 leaves open.** None changes a computation. (1) IT-2104 line 5 for a Yonkers worker who lives elsewhere: no text limits it to residents and none extends it to nonresidents; the helper gives no line and says to ask the employer (Helper 13). (2) A New Jersey resident whose only employer is in New York: no document says such an employer must accept an NJ-W4; the helper gives no line (Helper 13). (3) The IRS Tax Withholding Estimator's question list was not read (interactive tool). (4) Extra withholding larger than the paycheck: no official rule; the warnings of Helper 6 are a page choice. (5) 27 or 53 paydays: Pub 505 and Pub 15-T are not reconciled by any document; Helper 10 follows the employer's count. Not needed by the method of Helper 1: the "withhold at higher single rate" box, the IT-2104-I Part 5 and 6 charts, the Pub 15-T wage bracket tables, how NYS-50-T column 5 is built, and the older NJ-WT edition.
- **Withholding helper: two choices for the owner to confirm.** The exceeds-pay warning (Helper 6) is new beside the owner's half-of-pay one. A joint return where one working spouse has no stub shows no plan at all, rather than a plan for the other spouse alone (Helper 11). Each is cheap to change before the page ships.
- **Social Security box: 2026 line text is a draft.** The 2026 Form 1040 line instruction for the excess Social Security credit comes from the draft instructions (`research/33` E8, "in excess of $11,439.00"). The 2026 maximum itself is final (E13, E21, E23). Recheck the line text when the final 2026 Form 1040 instructions are posted. The other points listed here while writing section 17 were ruled on 2026-12-14 (SS 1, 5, 10, 11, 12, 13, 14, 15, 16).
- **Next-year plan: 2027 values carried over from 2026.** The 24 rows of `docs/spec.md` 18.10 marked "carried over from 2026" (and the New Jersey status amounts of 18.10.8) wait for the 2027 forms and instructions; each is listed on the page through `provisionalItems`. The seven open points of section 18.15 were ruled on 2026-12-14 (Next year 16 to 22); what stays open is in `docs/roadmap.md`.
- **HSA money outside payroll.** New Jersey and New York treatment of employer HSA contributions and of contributions made directly (outside payroll) is not settled by an official source, so neither is modelled (`research/12`).
- **Paycheck withholding functions: ten open points.** `docs/spec.md` 19.13 lists them, each with the people and pay it affects and the source that would settle it. The largest: whether a New York-only employer withholds New Jersey tax at all (19.10), the single or married Table B for "Married, but withhold at higher single rate", and New Jersey's two cafeteria plan lines. The cent rules are settled by the publications' own examples except federal intermediate lines and Method 3 (at most 1 cent).

- **Plan for next year, simple view: what is not covered.** `docs/spec.md` 20.9 and S26. The exact route needs both spouses' forms for a tax both have when one spouse's pay changes (the joint withheld total cannot be split exactly; Simple plan 6); Yonkers pay below the last Method 7 line, and a New York employer that does take New Jersey tax out, fall back to the simple route only while pay is unchanged. Provisional item 22 now names only the 2027 IT-2104-I instructions PDF as unpublished (Simple plan 13).

- **New forms worked out by the page: what is not established.** `docs/spec.md` 21.9 lists the eight items of `research/36` section 6 with what the page does about each (the IT-2104 box for married filing separately is left for the person to pick; New York and New Jersey say nothing on when a new form starts or that it replaces every line of the old one).

## 2026-12-28: The two pay views stay in place

The owner: "when I switch between "each paycheck" and "whole year" the text seems to jump awkwardly [...] make it consistent". Rules: `docs/spec.md` 26 DB12.

1. **The same lines in both views.** One "Income tax" line against three moved everything below. A paycheck now names each tax, which a real pay stub does too.
2. **The section keeps the taller view's height.** Only the extra Medicare tax can differ, and the sections below stay put even then.

## 2026-12-28: Next year's children and childcare

The owner asked for as few questions as possible about the children, one childcare box, and nothing for the rest. Rules: `docs/spec.md` section 29.

1. **One question.** "Any of these in <Y + 1>?", with a button per change that alters a tax rule, not a box per age and not a second list of the children ("can we consolidate those questions"). A tap is enough for one child; more taps count more.
2. **The page tests whether a question matters.** It works out next year's tax both ways and leaves the question out when the tax changes by less than $100 (the owner: only "what ages of children actually matter significantly for taxes"), so no list of incomes and credits has to be kept by hand.
3. **Not aged by itself.** The page knows age groups, not birthdays, so it cannot tell who turns 13 or 17.
4. **"No longer dependents" is one question.** Which of the older ones leaves changes the tax only a little (New Jersey's college exemption, the earned income credit); the likeliest go first.

## 2026-12-28: Next year's investment income

The owner: "Can we add the investment income boxes to the next year rather than guessing from the previous year?" Rules: `docs/spec.md` section 28.

1. **The boxes start at this year's amounts.** The same rule as every other next-year box; the amount used is now in view and can be changed.
2. **Qualified dividends follow the dividends down.** They are a part of them; otherwise lowering the dividends alone would leave an impossible entry.

## 2026-12-28: Yearly total, icons, giving this year

The owner: "the "your pay line by line" whole year is missing a totals line at the bottom. can we also add some icons to each folder section [...] can we add the donations percentage on the breakdown as well for the current tax year." Rules: `docs/spec.md` 26 DB10 and DB11, 27 GV5.

1. **The total is the paychecks' take-home, per person.** Income tax on a joint return has no true split, but what is taken out of each person's pay does.
2. **Extra Medicare tax became a line per person.** Without it the total would be too high above $200,000. Each employer takes it out on its own worker's pay, so the split is exact.

## 2026-12-28: Your giving

The owner asked what share of the after-tax income goes to donations and scholarship gifts, counting the 401(k) less the tax it would have cost. Rules: `docs/spec.md` section 27.

1. **The tax on the 401(k) is a second full calculation, not a rate.** With nothing in the 401(k) the whole of next year is worked out again. A top bracket rate would miss brackets crossed, credits that shrink and the state taxes.
2. **The full gift is compared, not the gift less the tax it saves.** That is the owner's formula; the saving already raises the take-home.
3. **HSA and health premiums stay out**, as the owner listed only the FSAs and the 401(k). The small line says so.

## 2026-12-28: Three sections

The owner, after seeing the bar inside "Details": "Rather than put each section into details, move each section into their own collapsible unit." Rules: `docs/spec.md` section 26.

1. **All three start closed.** The step was asked to fit on one screen, and each closed section already shows its main number: the money to spend and the take-home per paycheck.
2. **No "optional" tag on "Already partway through <Y + 1>?".** The section is now in view, and the owner said earlier "I don't want anything optional". The tag shows only "in use" or "not finished".
3. **This household's notes sit at the end of the first section**, so nothing stands between the three.

## 2026-12-28: Details bar

The owner found the open "Details" of the plan hard to read and chose option C of three mocks (folding rows, cards, one bar): "go with option C . remove the "good to know" section as it doesn't really provide any value". Rules: `docs/spec.md` section 26.

1. **The last piece is what is left of the income.** So the bar always adds up, also when the calculation cut a pre-tax amount to fit the pay. Inside it the health premiums take the difference, because the 401(k) is cut last.
2. **State and city taxes share one piece.** Separate colors for New York, New York City, Yonkers and New Jersey were too close to tell apart in dark mode (checked with a color-blindness check); the row opens to show each tax.
3. **General notes are gone; three household-specific ones stay.** They show only when they apply and say something no number does: why too much is taken out, the percent for a payroll that takes one decimal, and that New York gets a copy of the form. The mock's list did not show these to the owner, so he was told.
4. **The page no longer says that some <Y + 1> figures are unpublished.** It was one of the removed notes. `docs/spec.md` 20.7 and the engine's `provisionalItems` still list them.
5. **Whole dollars per paycheck that add up.** Rounding each line alone can be off by a dollar in the total; the leftover dollars go to the lines with the most cents.

## 2026-12-28: Scholarship credit and money to spend

The owner asked for the new federal scholarship credit ($1,700 a person, $3,400 a couple) in the plan for next year so it changes the W-4 entries, and for the total money there is to spend, counting the health and dependent care accounts as spent in full.

1. **One box per person, not one per couple.** The proposed regulation treats joint filers as separate taxpayers and allows $3,400 only when "each spouse has made qualified contributions". One household box would count one spouse's $3,400 gift twice over the limit.
2. **Counted up to $1,700; the rest goes under Donations.** The part above the maximum may be deductible, the counted part never is. Two boxes keep that split visible.
3. **Step 3 may hold the credit.** Step 4(c) goes down first. Only when it is 0 and too much is still taken out does Step 3 rise. The withholding regulation needs the gift made or a binding commitment, so the page says so by the entry. An exception to Near zero 2.
4. **No New York deduction for the gift.** No official New York text on it was found. Leaving it out can only overstate New York tax.
5. **Money to spend is a page total: take-home pay plus health FSA plus dependent care FSA, less all donations.** The owner's formula, word for word: "don't include 401k or any other deductions". So HSA, 401(k) and premiums are not added. The owner's last word on donations, the same day: "subtract all donations and make sure to have a tiny line of text for what is included/not included in the number". It is a sum of existing outputs, so no engine key was added.
6. **The plan step may be taller.** Two rows were added in view, so the measured height limits went up (24.7 SP6). Boxes in view beat a folded box nobody finds.
7. **Carryforward of unused credit is not computed.** It needs a prior return.

## 2026-12-22: Take-home pay per paycheck

Owner, 2026-12-22: "in the details of next year, could you estimate the 'take home pay' for each person per paycheck". Rules: `docs/spec.md` 20.8.14 (TH1 to TH6, NP38 to NP40). Page only; no engine change.

### 2026-12-22: Take-home 1. A small per-paycheck table, not one row

The owner wants it simple. One bold row "Take-home pay, per paycheck" under the yearly per-person table was the first choice, but the yearly rows above it cannot explain a per-paycheck figure: one paycheck carries each employer's per-paycheck tax table, a per-week disability limit and the Social Security rate before its yearly base, none of which is a yearly line divided by the paychecks. So each block gets one compact table, "Each paycheck", with one column per working person and six rows at most: Pay; Taken out before tax; Social Security and Medicare; Disability and family leave (with unemployment for a New Jersey job); Income tax; Take-home pay. The last row equals the first less the others. Where each line comes from (rule, then source id): Pay and Taken out before tax, TH3 (1) and (2), 20.5.1's per-paycheck amounts of X'; Social Security and Medicare, TH3 (3), section 4's wages, `PARAMS[Y + 1].payroll` from `research/34` Y9 page 29 and Y10, per payment by `research/33` E13; disability, TH3 (4), `research/34` Y25 (60 cents a week; `research/02` open item 4 for the 52 weekly caps); paid family leave, TH3 (4), `research/34` Y35 and Y36 ("each pay period"); New Jersey unemployment, workforce, disability and family leave, TH3 (4), `research/34` Y37, an even spread (Take-home 2); income tax, TH3 (5), the section 19 paycheck functions at the listed entries (`research/29`, `research/35` and the 2027 tables of 19.11), the fixed percent by 22.5.3 and RY9, and with the "Advanced" area applied RY6 and RY9.

### 2026-12-22: Take-home 2. New Jersey contributions are an even spread

`research/34` Y37 gives the 2027 worker rates and the taxable wage bases, and no quoted source states how a New Jersey employer takes them per paycheck. The rule asks for no method the page cannot cite, so the New Jersey line is the person's yearly amount (section 7, in cents from `PARAMS[Y + 1]`, the amount the engine rounds to whole dollars) divided evenly over the paychecks, and TH5 (a) does not name the New Jersey bases. Two smaller readings are also the page's own and are stated in TH3: the New York disability cap per paycheck is the 52 weekly caps of `nyDblAnnualMax` over the pay periods (60 cents weekly, $1.20 biweekly; 52 / 24 and 52 / 12 weeks for semimonthly and monthly pay are not quoted anywhere), and the fixed percent is applied to each paycheck's New York wage base, as RY9 does.

### 2026-12-22: Take-home 3. To the cent

The yearly tables of "Details" are whole dollars. A paycheck is paid in cents, every part of it is a cent amount, and the owner should be able to check the take-home figure against the lines above it exactly, so this table alone shows cents.

### 2026-12-22: Take-home 4. Measured heights of the open "Details"

The audit household of NP28 is joint, so its open "Details" grows by this table. Measured on the built page: before, 1,596 px at 1280 wide and 3,042 px at 390; with the table, 1,817 px and 3,366 px. The limits become those plus about 5%: 1,908 and 3,534 px (were 1,676 and 3,194). The step with "Details" closed does not change.

## 2026-12-21: SS 13. Less common situations shows only the label and the box

Owner, 2026-12-21: "This section is way too wordy. simplify it. no need for all the text besides the part that says 'Social Security taken out of your pay, all employers combined'". So the open fold keeps, per person, the heading (two people only), the label and the money box (`docs/spec.md` 17.10). The group heading, "Most people leave this blank.", the "Fill this in only if" hint, the hint under each box and the five notes are removed. The fold, its title and "Optional" tag, the field ids, the input sent, saved data and export are unchanged. The two check notes that appear only after an amount is typed (W3, W4) were two and three sentences; each is now one sentence. The not-working line stays: it replaces the box for a person who does not work.

## 2026-12-21: Per person on a joint return

Owner, 2026-12-21: "In the details of the next year's calculations, can you do the breakdown of taxes per person?" Rules: `docs/spec.md` 20.8.13 (PP1 to PP4, NP35 to NP37). Page only; no engine change.

### 2026-12-21: Per person 1. Joint income tax is not split

On a joint return the federal, New York, New York City, Yonkers and New Jersey income taxes are figured once for the couple: one taxable income, one rate schedule, one set of credits. No form or instruction gives a per-person share of a joint tax, so any split (by pay, by wages taxed, by withholding) would be the page's own assumption, and hard rule 1 allows no number without an official source. So the table shows per person only what is each person's own: pay, amounts taken out before tax, Social Security and Medicare, disability, family leave and unemployment (each figured per person by its own rule), and the income tax each payroll takes out, which each employer figures from that person's own form and pay. One muted line says why the joint tax itself has no amount per person.

### 2026-12-21: Per person 2. Income tax taken out per person, and why it adds up

The engine's plan returns only the household projection per tax, not each person's part of it. The page already works out each paycheck's amount per person with the section 19 functions for the rest of the year (RY4); the same amount times the paychecks is each person's part, and for a fixed percent the engine returns the person's own `takenOutAfter`. The page shows the split only when the two parts, added in cents and rounded as 20.5.2 rounds, give exactly the answer table's "Taken out of pay" (less the extra Medicare, which the engine reports for the return only); otherwise the line is left out. Whole dollars are rounded so the two add up to the cell to the dollar: each part is rounded down, and the one or two dollars left go to the larger cents remainders. The simple route has only a household amount from this year and is never split.

### 2026-12-21: Per person 3. Measured heights of the open "Details"

The audit household of NP28 is joint, so its open "Details" grows by this table. Its limits are the heights measured on the built page with the table, plus about 5%, as the rule for them says; the step with "Details" closed does not change.

## 2026-12-18: "Advanced" removed, the rest of the plan year, payroll contributions

Owner, 2026-12-18: "I think we can remove everything under the 'advanced' section as it does not serve any purpose." Then: "create a new 'advanced' area where you can enter tax taken so far and how many paychecks remain. keep it very simple", for the plan year ("2027"). Earlier the same day: "I'm trying to make this extremely simple and easy to read", "I don't want anything optional", "don't give me too many details". Rules: `docs/spec.md` 20.8.12 (AR1 to AR8, N1 to N4, RY1 to RY13, PL1 to PL3, PN1, PN2, NP23 to NP34) and section 13 PC1 to PC4. Page only; no engine change.

### 2026-12-18: One-screen plan 27. Everything under "Advanced" goes

The forms choice, "Your forms", "Who takes the extra", "Show every box", "Compare with <Y>" (section 23), the notes, "How this was figured", the provisional list, "What this plan does not cover" and the attention line under the answer are removed. With the page always working out the forms itself (One-screen plan 3), "Copy my current forms" and hand edits only led away from the plan the page shows; the attention line had no item left once no form box exists (20.8.12 A4). Four notes that change what a person does stay in "Details" as plain lines (N1 to N4); the rest restated how the page works.

### 2026-12-18: One-screen plan 28. Old entries are kept, written back by the old rule

Saved data and files hold copied or edited forms, `formsMode` and the share. Hard rule 9 forbids dropping them, so they load, are kept and are written back, never shown or sent (AR2), like the pay stub entries of 2026-12-16. They are written back by exactly the rule the page used before (a year that loads as "auto" writes none), so every existing file and saved year exports to the same bytes. An other-state answer the page proves from this year's tax is kept as read in a year with kept forms, because the earlier page wrote it as read in that mode.

### 2026-12-18: One-screen plan 29. A couple's extra always splits by pay

"Who takes the extra" went with "Advanced" (draft open point 3, owner's answer: "the split between two people is always by pay"). The next-year input never carries `withholdingPlan`; a saved share is a kept entry.

### 2026-12-18: One-screen plan 30. The import review says when entries are kept but unused

Draft open point 4, owner's answer: one plain line per year on the import review (AR5), so a person whose file held copied forms sees why the numbers are the page's own.

### 2026-12-18: One-screen plan 31. A tax the page cannot plan shows as "not counted"

Draft open point 2, owner's answer: a New York employer that takes New Jersey tax out (or the reverse) and Yonkers pay below the last Method 7 line were reachable only through "Copy my current forms". Now that it is gone, such a tax shows "not counted" in the table with one line under the big answer, as an unanswered other-state question already does (OS9a), and the answer for the other taxes still shows (AR8).

### 2026-12-18: One-screen plan 32. The new "Advanced" is about the plan year

Draft open point 1, owner's answer "2027": the area re-plans partway through <Y + 1>. Per person it asks the paychecks left and, per tax the employer must take out, the income tax taken out so far; the answer counts both and the payroll list shows the change lines for the remaining paychecks (RY1 to RY9). It sits as the last line inside "Details", closed, with only its boxes: the owner asked for an area that is "very simple", and inside "Details" the step does not grow when it is closed. Its entries are new export fields (`nextYear.paychecksLeft`, `nextYear.takenOutSoFar.*`): the old `paystub` fields mean the rest of the selected year and keep that meaning.

### 2026-12-18: One-screen plan 33. No engine change for the rest of the year

Draft open point 5, owner's answer: no engine change. The page works out each remaining paycheck's amount with the section 19 functions (as section 23 did) and checks itself on every run against the engine's projection (RY4); where section 3 would reduce a pre-tax amount, or the check fails, the area says plainly that it cannot work out the rest of the year, never a number. A Form W-4 Step 3 decrease is never shown (no source for one on a <Y + 1> form, 20.5.7); an amount taken out above what is needed lowers only the extra lines, as Helper 4 does.

### 2026-12-18: One-screen plan 34. Payroll contributions: one line, two notes, two data checks

From the audit of 2026-12-18 (`payroll-contributions-audit` in the owner's workspace): every rate, wage base and maximum for 2025 to 2027 matches the official text, and New York takes no unemployment contribution from an employee. Built: one plain line in "How the <Y + 1> tax adds up" with next year's disability, family leave and (with a New Jersey worker) unemployment contributions, hidden at 0 (the owner asked for one line, not the audit's table); two notes under "Paycheck taxes" (New York unemployment is paid by the employer; New Jersey's extra from two employers comes back on the New Jersey return); and vectors tying the stored rates to the printed maxima (PC1, PC2). PC3 and PC4 are written in section 13 for the comparison harness and the reference build, whose workers read only the spec. Not built (the audit's questions 1 to 4, no ruling): the Form NJ-2450 refund (the owner's 2026-12-14 choice SS 2 stands), paid family leave per New York employer, typed contribution amounts, and benefits received as income.

### 2026-12-18: One-screen plan 35. Worked cases confirmed with the page's routine

The draft's cases RY-A to RY-D emulated the routine for New Jersey homes without dependents. Run again with the page's own routine in the fake DOM and the engine's `withholdingPlan`: every listed entry (Step 4(c) $1, $257 and $254; line 3 $22 and $21; 4.77%) and every section 16 figure matched; no number changed.

### 2026-12-18: One-screen plan 36. The question columns go side by side from 940 px

OS3 said the two people's columns sit side by side from 700 px wide; the page (`src/page.html`, `.nx-inputs.nx-pair` at `min-width: 940px`) and its layout tests use 940 px. The spec now says what the page does; the payroll groups still go three to a line from 700 px (OS5).

## 2026-12-18: One-screen plan, Preview 3

The owner approved the mock "Preview 3" (`.claude/output/tax-calc/simpler-plan-step-mock.html`) and said "build it out": "I'm trying to make this extremely simple and easy to read", "I don't want anything optional", "I only want to see the fields that I need to fill out in my withholdings, in my employer's payroll configuration", "remove the 'provisional' tag". The rules of `docs/spec.md` 20.8.11 were written before the mock and now follow it (rows marked "(Preview 3)").

### 2026-12-18: One-screen plan 14. Every next-year amount in view, grouped as deductions from pay

The mock shows, per person, "Pay, a year" and "Paychecks, a year", then "Deductions from your pay in <Y + 1>" with 401(k), health plans per paycheck, health FSA and HSA, and under "Both of you" donations and the dependent care FSA, each prefilled with this year's entry, with its ± tag and a muted "max $N" (OS2, OS3, OS3b). So the fold "Change what you expect in <Y + 1>" goes: all seven amounts are in view and none is folded. The tag for an amount with no base reads "new", the mock's word. The existing limit rules are kept exactly: the 401(k) and health FSA are used as entered with a plain line, the HSA and dependent care FSA are held to the max (OS3c). At wide widths the two people's columns sit side by side (the owner was asked whether the deduction boxes should sit in two columns at wide widths; that was the recommended option and he said "build it out"), so the step is as short as the rows allow.

### 2026-12-18: One-screen plan 15. No provisional tag in the step

"Remove the 'provisional' tag." The heading reads "Plan for <Y + 1>" alone. One muted sentence at the end of "Details" says some figures are not published yet and the earlier year's are used; the list of those figures stays inside "Advanced" (S25; its mark was kept here and removed by One-screen plan 23), and every place outside the step is unchanged.

### 2026-12-18: One-screen plan 16. Payroll fields in plain words, no muted lines

The labels are the words a payroll screen uses ("Filing status", "Two jobs box", "Dependents amount", "Extra per paycheck", "Allowances", "Rate letter", "Flat percentage"); the form and line of each stay in the spec table and on "Your forms". The mock has no "Leave the rest of this form empty." and no "Set up both payrolls this way" line, so neither is in view: a field not listed is one the plain form leaves empty, and both sentences are in "Notes on this plan". The groups of one person sit three to a line, which is what makes the payroll part about as tall as one group.

### 2026-12-18: One-screen plan 17. "auto" writes nothing new

Writing every mode and the routine's boxes, as first ruled, would have changed the export of every existing file with a working person (the routine fills the boxes on load). The routine is a pure function of the saved entries, so in "auto" mode the boxes are not saved, and `formsMode` is written only when loading would not give it back ("new"; "current" with no copied box). Every file written before exports to the same bytes, and nothing is lost: loading reruns the routine.

### 2026-12-18: One-screen plan 18. Heights measured on the built page

OS17's limits are the built page's measured heights plus about 5% for fonts, replacing the row-count estimate of One-screen plan 10, which assumed side-by-side payroll blocks and muted lines that Preview 3 does not have.

### 2026-12-18: One-screen plan 19. The table has no total row

The mock's table lists the taxes with a "Result" column and no "Total" row: the big answer beside it is the total. Each row still adds up (tax = taken out of pay + paid directly + result).

### 2026-12-18: One-screen plan 20. Found while building: the waiting question, the health FSA above its max, folds not saved

Three gaps the built page showed. (1) A couple with a New York job and a New Jersey job at a New Jersey home, the other-state answer blank: New Jersey tax has a simple-route figure (from the New Jersey job's own withholding), so OS9a as first written (`balanceAfter` null) did not apply and R1 hid the whole answer behind one fill-in line. OS9a now also covers a tax R1 lists in "auto" and "new" mode when it waits on the same question; the answer shows without it, as for the audit household. (2) With no slider, A3's "held to M" (the slider's top) silently cut a typed health FSA above the limit to the limit; NP16 and OS3c say the 401(k) and health FSA are used as entered, so the typed amount is used and OS3c's line says so. (3) OS12 says "Details" and its folds start closed on every load and are not saved; the page saved them with the other result folds. They are now kept out of the saved state, as section 23 already does for its folds.

### 2026-12-18: One-screen plan 21. Typing waits, saving does not

OS10 delays the routine and the plan while typing. This year's entries are saved at once (only the next-year call waits), so a reload right after typing loses nothing.

### 2026-12-18: One-screen plan 22. Which entries make a saved year load as "current"

A saved year with no `formsMode` loads as "current" when a box "Copy my current forms" empties holds an entry (OS8). The Form IT-2104 status a person picks in their New York State payroll group at married filing separately (OS6 (b)) is an answer the routine asks for, not a copied form, so it does not count; without this a saved "auto" year at married filing separately came back as "current". R12's "press again" line is gone: the routine reruns by itself in "auto" mode, and in "new" mode the plan's `write` is listed (R6).

### 2026-12-18: One-screen plan 23. No provisional tag inside "Advanced" either

"Remove the 'provisional' tag" covers the whole step: the list heading in "Advanced" (S25) reads "Not yet published for <Y + 1>" with no "(provisional)"; the list and the muted sentence in "Details" stay.

### 2026-12-18: One-screen plan 24. The dependent care FSA box shows whenever donations do

The owner on the live page: "its missing dependent care fsa". The "Both of you" row showed donations but not the dependent care FSA because A1 showed the FSA only when this year's FSA person ("Whose paycheck it comes from", default "You") works; with that person not working and the other working, the box was hidden, even when this year's amount was 0 and the answer had never really been chosen. Now the box shows whenever a person is in the plan (OS3d). Whose pay it comes from in the next-year input: this year's person when in the plan, else the one working person (two working people always include this year's person). To keep every existing household's plan the same, an untouched box keeps this year's FSA exactly as copied before (on this year's person, where section 3 reduces it to 0 for lack of pay, already a page problem this year); only a typed amount moves it. Nothing new is saved: the plan's person follows from this year's entries.

### 2026-12-18: One-screen plan 25. The person names read as headings

"Can the headers of 'you', 'spouse' and 'both of you' be a bit more clear that they are headers." The names were bold text the size of a label. They now use the shaded band of the payroll list's person bars, so both halves of the step mark a person the same way, with a little space above; "Deductions from ..." becomes a level-4 heading, smaller, so the order of the headings is clear to a screen reader too (OS3). The bands add about 10 px a person row: the audit household's step went from 882 to 892 px at 1280 px wide and from 1,866 to 1,903 px at 390 px (answer 353 to 363 and 829 to 845 px), so OS17's limits are the new measurements plus about 5% (940, 380, 2,000 and 885 px).

### 2026-12-18: One-screen plan 26. Long values stay in their own column

The owner's screenshot at a wide width, dark theme: the yearly note of the health plans box ("$13,368.42 a year") ran past the "You" column into the "Spouse" column's label. The row grid gave the note a column that could shrink to nothing while the label never wrapped, so a long note simply overflowed. Every part of a row is now as wide as its content, and the label and the note wrap at their spaces inside their own column when the row does not fit (OS3). Switching to one column earlier was the other option; it would make the step taller at every width from 940 px up, while wrapping only adds a line when a value is long.

## 2026-12-18: One-screen plan

Owner, after picking "A fixed percent of pay" and seeing empty Form IT-2104 boxes, an optional "Percent taken out in 2026" box and no percent for 2027: the step is "still way too long"; show only the summary of what comes back or is owed, the fields his employer's payroll setup asks for, and the rest in a concise fold; nothing optional, nothing that other screens already hold. Then: pay and donations as tight boxes with a ± percent, a per-paycheck box for health plans, and the health FSA and HSA in view with the new maximums. His payroll's New York screen has Filing Status, Exemption 1, Amount Type (Flat Percentage), Amount $ and Percentage % with two decimals. Rules: `docs/spec.md` 20.8.11 (OS1 to OS19, NP11 to NP21). Page only, no engine change. The owner reviews a mock before it is built, so these rules may change after that review.

### 2026-12-18: One-screen plan 1. Four things in view

The questions, the answer, the payroll entries and one closed "Details" (OS1). Everything else the step had (forms boxes, "Show every box", "Compare with <Y>", notes, "How this was figured", "who takes the extra") moves unchanged into "More" inside "Details", so nothing is removed, only out of view. The sentence under the big answer, the "figured with <Y + 1> rules" line and the "if you change nothing" line move to the top of "Notes on this plan"; the table already says "Pay $X directly" for a tax paid directly.

### 2026-12-18: One-screen plan 2. Tight boxes with a percent tag, no sliders

The owner changed his mind on the sliders: one box prefilled with this year's figure and a live "+4.0%", "-2.5%" or "same as <Y>" beside it, for pay, donations and every next-year pre-tax amount (OS3, OS3a). One decimal, exact integer rounding half up; "+0.0%" when a change rounds to zero but is not zero, so the tag never says "same" for a different amount; "no <Y> amount" when there is no base. Defaults, limits and saving are the existing rules (S4, A2, A3); only the slider form goes.

### 2026-12-18: One-screen plan 3. The button's routine runs by itself

"There is no button to press and no empty form box in view." The forms mode gains "auto", the default: the routine of 21.4 B1 to B3 runs whenever anything it reads changes (OS8), so the payroll entries are always filled. "new" (refilled only on request) and "current" (copied forms) stay for "More". Every mode is written to the file now; a missing value loads as "current" when copied boxes exist (forms saved before this change) and as "auto" otherwise, so nobody's copied entries are overwritten on load. A page from before this change reads "auto" as "current" (its rule for an unknown value), which only changes wording there.

### 2026-12-18: One-screen plan 4. Editing a box stops the routine

If the routine kept running after the person edited a box in "More", it would overwrite the edit on the next keystroke anywhere. So an edit sets "new" and one line in view says so, with "Work them out again" (OS8, OS11 (b)). Saved "new" from before this change loads as "new", not "auto", for the same reason: the page cannot tell an untouched press from an edited one, because tags are not saved.

### 2026-12-18: One-screen plan 5. Every payroll field, at 0 too

The owner copies the entries field by field into the payroll screen, so every field the form's payroll setup asks for is a row with its value, 0 and "not checked" included; only fields the plain form leaves empty (W-4 Steps 4(a) and 4(b), IT-2104.1 at 100) are named in one muted "Leave the rest of this form empty." line (OS7). Labels are plain words with the form line in parentheses, so they match both a payroll screen and the form.

### 2026-12-18: One-screen plan 6. Answers asked where their payroll field is

The New York switch, the other-state question (only when this year's amount cannot settle it, 21.4 B10 case 3) and the separate filer's IT-2104 status are asked in the person's payroll block, not with the pay questions: each is a fact about that payroll (OS6). An unanswered other-state question no longer hides the whole answer: the other taxes show, the waiting tax reads "not counted yet" and one line says what to answer (OS9a). Safe because each tax's route and balance read only its own forms (21.3.3 "Order").

### 2026-12-18: One-screen plan 7. No optional fixed-percent boxes; two decimals

This year's percent and the person's own New York tax are removed from the page (OS13). The page sends `percentDecimals` 2 with no percent, which 22.3 already accepts, so the percent has two decimals as payroll screens take; this year's New York tax comes from "Tax already taken out" by 22.4.1 rule 2, else the pay base of 22.4.3 applies. No engine change. Saved values load, stay and are written back, never sent (as the pay stub entries). Checked consequences: `FLAT_ENTRY_INVALID` and `FLAT_WITHHELD_ABOVE_TOTAL` cannot occur from the page; `FLAT_WITHHELD_NEEDED` occurs only when the table part's exact route is blocked, and in the default mode the page then shows the line for that block, which is the one thing to fix; in "current" mode its line now says to copy the other person's IT-2104. The two-decimal hint and its extra call are gone; one note says to round up if the payroll takes one decimal.

### 2026-12-18: One-screen plan 8. Health plans per paycheck, sent as this year's entry when untouched

The owner wants to update the health deductions per pay period. The page's health premiums entry is yearly, so the box shows this year's entry divided by the paychecks, to the cent, and sends the typed figure times the paychecks. Untouched, it sends this year's yearly entry exactly, not the rounded figure times the paychecks, so nothing moves when nothing changes (OS3b; $3,000 over 26 is $115.38, and 26 x $115.38 is $2,999.88). What is saved is the typed per-paycheck figure (`nextYear.healthPerPaycheck`), so changing the paychecks keeps what the person typed. No limit: section 3 has none for health premiums beyond the salary fit. The health FSA and HSA keep 20.8.9's rules and show the <Y + 1> maximum the engine applies.

### 2026-12-18: One-screen plan 9. Cost of running the routine on every change

Bound from section 21's own searches (OS10). Measured about 0.05 ms per next-year call in Node; the audit household needs about 11 calls. The worst case is the IT-2104 scan, about one call per $1,000 of pay when the worksheet count is that large, about 50 ms at $1,000,000, so the routine runs on every change, after a 300 ms pause in typing. The display-only probe calls and section 23's rows are computed only when "More" is open.

### 2026-12-18: One-screen plan 10. Heights from row counts

The first targets (800 px at 1280 wide, 1,600 px at 390) cannot hold the payroll rows the owner asked for: the audit household has 14 rows per person, side by side, plus the questions and the table, 31 lines at about 28 px. The limits are set from the row count: 1,060 px and 1,850 px (OS17).

### 2026-12-18: One-screen plan 11. "How the tax adds up": only section 11's keys

The owner asked for high-level lines such as "this is how much you get for dependents". Each line of "Details" (a) reads named output keys of the next-year call (OS12 (a)); pay is the input the page built. No line for amounts taken out before tax as a number of its own: no output key holds it, so the line shows the wages after them (`fed_wages`). The federal lines follow section 6's total tax formula and may not add up only when credits exceed the tax before credits.

### 2026-12-18: One-screen plan 12. Folds never open by themselves

Opening "Your forms" on its own (on a pay change, a check message, a loaded percent) is what made the step long. Anything that needs attention shows as one line under the answer with a "Show" button that opens the right fold (OS11).

### 2026-12-18: One-screen plan 13. Not done here

`docs/export-format.md`, `docs/architecture.md` and `CLAUDE.md` still describe the slider and button layout, `formsMode` with two values and no `healthPerPaycheck`; they change with the page.

## 2026-12-17: Shorter plan step

Owner: the "Plan for next year" step is too long. Measured for the audit household (2026, joint, New Jersey home, two New York jobs at $115,000 and $105,000, $14,000 federal and $5,200 New York State taken out, 26 and 24 paychecks, other-state answers "no", then "Work it out for me"; `docs/spec.md` 20.8.10): the page was 4,013 px tall at 1280 px wide and 5,524 px at 390 px, and the big answer started 2,600 px and 3,707 px below the step's top, under every form box. A mock (`.claude/output/tax-calc/condensed-page-mock.html` in the owner's workspace) measured seven layout changes one by one; folding "Your forms" closed after the press saved the most. Owner ruling 2026-12-17 ("did we just hide the inputs?"): condensing must not hide inputs, so "Your forms" stays open as before and the answer moves up instead: the button and the result sit above "Your forms" (K1). The other six changes are kept: the "All the numbers" table folded (K2), the "suggested" tag beside the box name with no reserved second label line (K3), a couple's forms side by side at wide widths (K4), one short-list table with a column per person and one line under it (K5), one slider hint and the change and box on the slider line at wide widths (K6), and the copying intro joined to the sub-line (K7). Page only: nothing sent, saved or exported changes.

Result, same household, measured in headless Chrome as the mock's script does: the big answer starts 779 px below the step's top at 1280 wide and 1,066 px at 390 wide; the step is 2,733 px and 4,733 px tall and the whole page 3,039 px and 5,138 px, with the closed "Compare with <Y>" section of section 23 in the result. The page test holds the answer within 1,100 px and 1,500 px of the step's top and the step below its height before this change (3,707 px and 5,119 px).

## 2026-12-17: This year's forms

Owner: "If possible can you guess what my 2026 withholdings looked like based on the numbers and point out where it might be different/changing for 2027." Decision taken with him: a closed section in the result of the plan for next year, "Compare with <Y>: what your forms probably looked like", page behavior only like the button (it calls the section 19 paycheck functions with `PARAMS[Y].paycheck`; no engine function changes, no new `PARAMS` value), shown only when `PARAMS[Y].paycheck` exists and the plan has its big answer. His rulings that bind it: the page can never know the real forms, so every row is a setup that would have taken out what was entered, several matching setups are listed side by side, and no assumption is hidden; every figure comes from the section 19 functions with Y's tables and the person's own entries; plain words, detail folded. Rules: `docs/spec.md` section 23 (CY1 to CY29, NP7 to NP10, cases 31 to 35).

### 2026-12-17: This year's forms 1. Page only, and hidden when it cannot work

Nothing the engine returns changes and nothing new is sent or saved, so the comparison harness has nothing to compare; the page test NP9 recomputes each shown amount from `_internal`. When Y has no paycheck tables (2025 today) or the plan has no big answer, the section is not on the page at all, with no "cannot" line in its place: a closed section that can only say it has nothing adds a fold to an already long result. The owner's brief listed "no paycheck tables for Y" as a one-line case; the decision taken for the section ("shown only when `PARAMS[Y].paycheck` exists") makes that line unreachable, so it is not written.

### 2026-12-17: This year's forms 2. The assumptions are on the page, unfolded

Same paychecks in Y as entered for Y + 1, the same pay and pre-tax amounts on every paycheck, forms unchanged during the year, filing status matching the return, other lines empty, the employer's method to the cent; and, only when they apply, all work in New York State or Yonkers, an employer that does not have to take a tax out took none, New Jersey wages after 401(k) only (CY4). Each is a sentence inside the section, not in "Details", because the owner ruled that no assumption may be hidden and each one can move a row.

### 2026-12-17: This year's forms 3. This year's pay and pre-tax amounts, each kept apart, as entered

The setups are for Y, so they use Y's `salary` and pre-tax amounts as X sends them, spread over the paychecks by 20.5.1. The brief named 22.2's `priorPreTax`; that is one sum, and the wage bases need the amounts apart (New Jersey subtracts only 401(k), 19.3), so the same five amounts are used one by one. As X sends them, before any section 3 clamp: the employer took out what the person entered, and 22.4.2 reads `priorPreTax` the same way.

### 2026-12-17: This year's forms 4. One solved entry, on this year's higher-paid job

"Every setup is solved for the whole return with both jobs on the same plain form except for the one solved entry, placed as the button places it" (brief). The button's carrier is the higher-paid job by next year's pay (21.3.1 step 6); this year's guess uses this year's pay, because it describes this year's forms. When the two differ the <Y + 1> column says which form each entry is on.

### 2026-12-17: This year's forms 5. The employer's method without rounding to the dollar

The plan counts the smaller of the two federal readings (20.5.1), which suits a plan that must never leave tax to pay. A guess of what was taken out has no such side to favor, so it uses the method itself, to the cent, and says so (CY4 (5)). Rounding to the dollar moves a paycheck by at most 50 cents, inside the match tolerance of one dollar a paycheck.

### 2026-12-17: This year's forms 6. Which Step 2(c) settings exist

From the form text quoted in `research/36` 2.2: Step 2 is for a person who "hold[s] more than one job at a time" or a couple "married filing jointly and your spouse also works", and option (c) says "Do the same on Form W-4 for the other job" (M1 page 2; M1 page 4 "The box must also be checked on the Form W-4 for the other job"). On this page every person has one job (20.2.1), so a single, head of household or separate filer is in neither case and the box is not an option; a joint couple with two jobs has "not checked on both" and "checked on both", never one of each.

### 2026-12-17: This year's forms 7. "Matches": within one dollar a paycheck per person, judged on the shown dollars

A dollar entry (Step 3, Step 4(c), IT-2104 lines 3 to 5, NJ-W4 line 5) reaches any amount to within one paycheck's step, so one dollar a paycheck per person is the finest gap a setup can be told apart by, and it also covers the employer's optional dollar rounding and cents. The match is judged on the gap as shown in whole dollars, so "about $26 more" is never shown next to "not within $26" (case 33).

### 2026-12-17: This year's forms 8. Closest: not below for dollar entries, either side for counts and letters

For Step 3 and the extra amounts the brief pins "closest to the entered amount without going below it"; their steps are a dollar, so the gap is under a step. Allowances and rate letters move the amount in coarse steps (an allowance is about $1,000 of pay a year), so the nearest one on either side is the honest match, ties to fewer allowances or no letter (more taken out). When the entered amount is above the amount at 0 allowances, the row is the extra on line 3 (or 4, 5) instead, as the brief says.

### 2026-12-17: This year's forms 9. Search bounds, and marks in place of bounds

Federal Step 3 is searched up to U, where the carrier's own amount reaches 0 (proved in CY14), by halving, since the yearly amount does not rise as Step 3 rises (21.3.1 step 10). Allowances are scanned one by one up to Z of 21.3.3 step 16 (from there more allowances change nothing), because the New York amount is not always monotone at the cent (21.3.3 step 17). The brief offered the worksheet count as the allowance bound "if that is what bounds it"; it is not: the worksheet gives what the person is entitled to on this page's entries (lines 7, 9, 14 and 17 are 0 here, 21.9 items 16 to 18), not what was written on the form. So the bound is Z, and a count above this year's worksheet count W_Y is listed and marked. The same for Step 3 above the credits for the dependents (max of the form's printed amount and the return's child credits, 21.3.1): listed, marked, and the mark names the other entries that could explain it (other credits, Step 4(b) deductions).

### 2026-12-17: This year's forms 10. New York State: both readings, and two statuses for couples

Section 22's switch offers the tables and a fixed percent, so both readings are always listed; the switch only orders them. For couples the tables are tried with "Married" and with "Married, but withhold at higher single rate" (the single tables and Table B, Paycheck 4), because IT-2104's own advice sends two-earner couples to the second box (21.3, M7) and the two give different amounts. The fixed percent needs the person's own amount (22.4.1 rules 1 and 2); the household total of two New York jobs cannot be split (Simple plan 6), so then the page says so instead of guessing. Each percent is rounded half up to two decimals and checked by taking it back through 22.4.5, so the row shows what that percent really takes out.

### 2026-12-17: This year's forms 11. Optional taxes count 0

An employer that does not have to take a tax out (16.5 "O") has no form line that sets how much (19.13 item 6). The setups count it at 0 and the page says so (CY4 (8)); when only such employers could have taken the tax out and an amount was entered, one line says no form line explains it (CY29 (4)).

### 2026-12-17: This year's forms 12. New Jersey: the letter only, the main wage reading

The brief pins the rate letter with line 4 at 0. No letter is rate A or B by the line 2 box (19.9), so that letter is not listed twice. Line 4 is not searched: what an allowance stands for has no official text (21.9 item 14), so a count found by search would be a number the form cannot back. When no letter comes close the page says the forms probably had other entries (case 35). The cafeteria-plan reading of 20.5.1 is not tried; the assumption is stated when it could matter (CY4 (9)).

### 2026-12-17: This year's forms 13. The <Y + 1> column reads the plan as listed

Each row is set beside the value the plan lists for the same box: the boxes of "Your forms" as the shown call used them, with every `write` in its place (R6), in both forms modes, and the percent for a fixed-percent person. On the simple route in "current" mode the plan knows no box value, so the column reads "as now" (plus the added amount), and "as now" is never called a change.

## 2026-12-17: Flat percent

Owner: his employer does not use New York's withholding table for him; his payroll lets him set a flat percent of pay as New York State tax (5.5% this year). The plan for next year assumed the table and Form IT-2104, so it showed a New York refund he will not get and gave no percent to enter. He approved a per-person option, "My payroll takes a fixed percent of my pay for New York State tax", with the plan giving the percent to enter so New York State tax ends at about zero. The same day he turned it into a visible switch with nothing to type (Flat percent 8). Rules: `docs/spec.md` section 22. Research: `research/40` (F1 to F5).

### 2026-12-17: Flat percent 8. A switch in plain view, nothing typed, and the base for a blank percent

Owner ruling the same day, on the first build: the option sat in a closed "Less common" fold with a check box and needed this year's percent typed. He rejected both ("why do I have to enter anything? it should just fill it out for me"), and rejected the page guessing how his payroll works ("you shouldn't know about my payroll. provide options. we should switch in the UI between the options"). So:

- **A switch, not a fold.** Per New York worker, in plain view in that person's part of "Your forms": "New York State tax is taken out of <your / your spouse's> pay by:" "New York's tables and Form IT-2104" (default) or "A fixed percent of pay" (`docs/spec.md` 22.8 P1). The page never picks the answer and never moves it. It maps to the existing `nyFlat.on`, so saved data and files are unchanged (an old `on: true` loads as the second answer; format 1, `STORAGE_VERSION` 3, no field added).
- **Nothing typed.** The percent to set is given at once. This year's percent and the person's own New York State tax for this year are optional and only make the result closer. `FLAT_PERCENT_MISSING` and `FLAT_WITHHELD_MISSING` are retired: never raised, still listed so an older output reads.
- **The base without this year's figures: next year's pay after the amounts taken out before tax** (`docs/spec.md` 22.4.3). It is the pay New York's own withholding rules apply to (19.3, 20.5.1), the same base the table route already uses for that employer, so it needs no knowledge of the payroll. When the person types this year's percent and this year's tax is known, the own base of Flat percent 3 still proves the base from the person's own entries and wins; that path is unchanged, so cases 19 to 22 and 24 read as before. A typed percent with this year's tax unknown applies the typed percent to the same pay base (case 23 changed from a fill-in line to a plan).
- **What this year's arrangement takes out next year, without a typed percent:** this year's tax scaled by next year's pay base over this year's (a fixed percent scales exactly with its base), rounded down. Unknown when this year's tax is unknown: the plan still gives the percent (the target is about the tax minus the other jobs' part, so it hardly depends on this figure), but the page does not state the "if you change nothing" line and says why (22.8 P7). New key `flat.nowKnown`.
- **Precision without a typed percent: one tenth of a percent**, rounded up as Flat percent 2. The two-decimal hint (22.8 P12) applies as written, so the engine reads `percentDecimals` with a blank percent.
- **Statuses with a blank percent.** The page must always give a percent, so the "keep this year's percent" shortcuts (`BALANCED` at a balance of 0, `UNDER_A_STEP` with no percent) cannot leave the person without one. The status still describes the change against the estimate of now: `INCREASE`, `DECREASE` as before; otherwise `BALANCED` when the listed percent leaves exactly 0, else `OVER_WITHHELD` `UNDER_A_STEP`, whose refund can then be a little above the estimate of now (the next step down would leave tax to pay). `balanceAfter` is always the outcome of exactly the listed percents, so the table and big answer stay right (22.5.3 step 6d).
- **One fill-in line left, where it cannot be avoided.** When the table job on the same joint return is on the simple route (no Form IT-2104 copied), its part of the household total can only be found by subtracting the percent person's own tax for this year. New code `FLAT_WITHHELD_NEEDED` asks for that one amount, or for the other person's Form IT-2104 (22.5.1 check 5a).
- **"Work it out for me"** is unchanged. With this year's figures unknown it counts the percent person at 0, so the table job claims the allowances that cover the tax on its own and the percent covers what is left, 0% when nothing is left (22.9).

### 2026-12-17: Flat percent 1. In the engine's plan, not on the page

The option changes the plan's New York State "taken out", its balance and the big answer, so it is an input of `planNextYear` (`spouses[i].nextYear.nyFlat`) and new keys of `nextYearPlan`, computed by both builds and compared by the harness (set `plan-nyflat`). A page-only overlay would contradict `nextYearPlan`. Cleaning sits in the plan's own cleaning step (20.4.1), not in `prepare`: `prepare` never reads `nextYear`, which is what NY1 and NY2 rest on. With the option off nowhere, every output is byte-identical (NF1).

### 2026-12-17: Flat percent 2. The percent to set, rounded up to the person's own precision

q = the smallest multiple of one step of the precision the person typed (5.5 gives steps of 0.1%) whose amount on next year's base covers the target, in exact integers (22.5.3). Rounded up so no tax is left to pay; what comes back is at most one step's worth (`tolerance`). The precision is sent as `percentDecimals`, because "5.50" and "5.5" are the same number.

### 2026-12-17: Flat percent 3. The base from the person's own entries; the smaller of two readings

The page does not guess what pay the payroll applies the percent to. This year's base is this year's New York State tax taken out of that person's pay divided by this year's percent, an exact consequence of the person's entries. It is carried to next year by the change in pay, read two ways: gross pay (S'/S) and pay after the amounts taken out before tax (w'/w, the New York paycheck wage of 20.5.1 per year). Nothing says which the payroll uses, so the smaller next-year base is taken: it gives the higher percent, so either way no tax is left to pay, and the page states the most that can come back because of it (22.8 P9).

### 2026-12-17: Flat percent 4. Who takes the change on a return with a table job too

Only the percent people take the change for New York State; a table job's IT-2104 line 3 is not changed on such a return. A percent moves both up and down with no floor at an extra amount of 0, so one place takes the whole change. Two percent people split it by the existing rule (16.7.4 with 20.5.3's weights). The household's "Tax already taken out" is never split by pay: this year's tax for the percent person comes from that person's own box, or from the household box only when that person is the only one whose employer can take New York State tax out (22.4.1).

On a tax with status `NO_PLAN` (for example a return blocked by check 6, `FLAT_ABOVE_ALL_PAY`), `share` is 0 for every person, whether or not step 2 of 22.5.3 made a split (`docs/spec.md` 22.6; the engine already did this, and the independent check found the text unclear).

### 2026-12-17: Flat percent 5. What the page says about the arrangement

Searched NYS-50 (12/26), NYS-50-T-NYS (1/27), the 2027 IT-2104 and its instructions, and the Department's text of 20 NYCRR 171.4(a) (`research/40`). Nothing official covers an employee-chosen percent of pay in place of the tables: the regulation lists three methods, all with the employee's IT-2104, and "In case of special situations, however, an employer may apply to the Commissioner of Taxation and Finance for permission to use another method" (F5); NYS-50 part P says the same (F1). No "substantially the same amount" method rule was found; the only such words are Tax Law 671(a)(1)'s general duty as NYS-50 quotes it. So the page never calls the percent official or allowed: it says the percent is what the person's payroll offers and that the page only works out the percent that covers the tax (22.8 P4).

### 2026-12-17: Flat percent 6. New York City and Yonkers keep their rules

Only New York State tax uses the percent. New York City has its own tables. For a Yonkers resident NYS-50 lets an employer take 16.75% of "the New York State withholding amount", which for such a payroll might be the percent amount, but no source says so; the Yonkers amount stays on the State table with IT-2104 line 1 (19.7), and the button writes line 1 as 0 for that person at a Yonkers home instead of searching it (22.9 B11, B12). Open point 22.10 item 3.

### 2026-12-17: Flat percent 7. The big answer names the percent's decimals

With the option on, the big answer could say "as close to even as whole dollars per paycheck allow" when the only thing left coming back was the percent's rounding step, which is not a per-paycheck dollar amount. Every change to New York State tax on such a return goes to the percent (22.5.2), so a refund left on that tax comes from the percent's decimals; a refund on any other tax still comes from whole dollars per paycheck. The sentence names whichever kinds are present (22.8 P13). With the option off the wording is unchanged.

## 2026-12-16: State allowances

Owner report: after "Work it out for me" the plan showed "About $2,281 back ... More New York State tax is taken out of pay than needed": the button wrote 0 allowances on Form IT-2104 and plain entries on Form NJ-W4. Owner: "the button should figure out tax form values for everything", each tax as close to zero as the form lawfully allows. Research: `research/39` (H1 to H6, each an earlier source fetched again; the worksheet lines, "Do not claim more total allowances than you are entitled to" and the NJ-W4 wage chart checked by a second fetch the same day). Rules: `docs/spec.md` 21.3.3 to 21.3.5, 21.4 B1, B4, B7, R9, R15, M6, M7, 20.8.8 S34, 21.9 items 13 to 24, 21.10 items 10 to 15, cases N12 to N19, 18.10.10 item 25. No new question for the person.

### 2026-12-16: State allowances 1. IT-2104 lines 1 and 2 from the worksheet, up to where the tax is even

The button writes on IT-2104 line 1 (and line 2 at a NYC home) the largest count from 0 to the worksheet count W that leaves that tax's next-year balance with no tax to pay, the same aim as the federal Step 3 (Near zero 1). Why: the instructions make W the entitlement and allow any count below it ("If you want more tax withheld, you may claim fewer allowances"; "Do not claim more total allowances than you are entitled to", H2), and the form certifies only entitlement (H1). Every worksheet line is a formula over existing output keys (`ny_household_credit`, `ny_care_credit`, `ny_eitc`, `ny_escc`, `ny_itemizes`, `ny_deduction`), the dependents, the home, the filing status and the investment inputs; lines the page cannot know (college tuition, real property tax, other credits, adjustments, the employer compensation expense program) are 0, which claims fewer. The count goes on the higher-paid New York job's form for a couple ("If the higher wage-earning spouse claims all the allowances ... your withholding will better match", H2), each person's own return when filing separately, and the search scans down from the top because the New York tables are not monotone in wages (16 places on the 2027 tables where one more step of wages takes out 1 to 12 cents less), so halving can miss the largest count. Rejected: (a) always W: it can leave New York tax to pay (case N13: W = 23 gives +522); (b) one more allowance with a line 3 extra: line 3 needs the employer's agreement (21.9 item 19).

### 2026-12-16: State allowances 2. The page says why New York tax still comes back

R9 gets four New York sentences (the worksheet gives none; at most W, all claimed; the job takes out no tax; one more would leave tax to pay), each read at display time like Near zero 5, so an edited box falls back to the old sentence. Note M6 lists the worksheet lines in words.

### 2026-12-16: State allowances 3. The search stops where more allowances change nothing

Above Z = ceil(gross pay per paycheck / one allowance per paycheck) the carrier's New York amount is 0 on every reading (proof in 21.3.3 step 16), so the search runs over 0 to min(W, Z), not 0 to W. Same balances, at most min(W, Z) probe calls (a count of 0 needs none: the result there is 0 either way), and no count above what changes a paycheck: above 14 the employer must send the form to the state (H2), and claiming fewer is always allowed. This narrows only the range searched; the result differs from "the largest count from 0 to W" only when W > Z, where it writes Z in place of W with the same balances. R15 says when more than 14 is written.

### 2026-12-16: State allowances 4. The NJ-W4 rate letter from the form's chart

At a New Jersey home with line 2 box 2 or 4, the button writes the chart's letter (H4 Instruction A) when the plain form takes out too much and the letter takes out less without leaving tax to pay; ties go to fewer letters. The chart is "designed to increase withholdings", but on rows with high own wages Rates C, D and E take out less than Rate B (above about $232,500, $260,000 and $454,000), and using the chart is the person's choice the form gives ("If you have chosen to use the wage chart") and the state's advice for two earners (H6). Cautious defaults: no letter at a New York home (the chart speaks of the NJ-1040), and no letter unless gross pay and New Jersey wages fall in the same printed cell (21.9 items 21, 22). Case N14: $1,035 back becomes $755.

### 2026-12-16: State allowances 5. NJ-W4 line 4 stays 0

No official text says what a New Jersey allowance stands for or how a working couple divides them (H4, H5, H6 searched again; the statute was not readable from an official source; `research/39` 5.2). Line 4 stays 0 (fewer takes out more, and only a decrease carries a penalty risk); R9 says so in one sentence when New Jersey tax still comes back, and M3 says how to claim them. First open item on `docs/roadmap.md`.

### 2026-12-16: State allowances 6. Data, not code

Two data groups, `PARAMS[year].paycheck.ny.it2104Worksheet` (2026 from H3, 2027 from H2, both final, same values) and `PARAMS[year].paycheck.nj.wageChart` (H4; 2027 carried over from the 1-21 form, provisional item 25). Like `fed.w4Step3`, only the page and the comparison harness read them; no engine function does, so the engine stays a pure tax function and no output changes. Exempt certificates stay out of scope (19.1).

## 2026-12-16: Donations slider 1. The plan for next year asks for next year's donations

The owner asked for a donations slider in "Plan for next year", next to the pay sliders, with the same look and a typed amount. It starts at the year's donations entry and changes only the next-year call's `donations` (`docs/spec.md` 20.8.9, 20.3 rule I9); 18.4 I5's copy stays the default. The page has one donations entry for the household (`donations`, split by the donations share when filing separately), so there is one slider. The percent steps of the pay slider do not work from a default of 0, so the range is the current-year donations slider's own scale without its income part (at least $10,000, or twice the amount rounded up), a layout choice. Saved per year and exported as `nextYear.donations` (format stays 1); old files and old saved data start at the year's donations.

## 2026-12-16: Pre-tax sliders 1. Next year's 401(k), health FSA, dependent care FSA and HSA

The owner asked for sliders for the four pre-tax amounts expected next year, in one closed fold "Other amounts that change in <Y + 1>" under the pay and donations sliders. Each starts at the year's entry and runs from 0 to the next year's limit read from `PARAMS[Y + 1]` with the engine's rule (`limits.k401`, `healthFsaLimit`, `fed.dcfsaLimit`, `hsa.selfOnly` or `hsa.family` plus `hsa.catchUp` at 55), so no limit is typed into the page. Changed the same day: the first version held every amount to the limit, an entry above it included, so a 401(k) entry with the age-50 catch-up (the engine has no age-50 entry or limit) or a health FSA above the limit silently dropped to the limit in the plan and changed next year's tax with nothing touched, where before the fold the plan copied the entry. Now an amount the engine uses as entered (401(k), health FSA: section 3 only warns) starts at this year's entry unchanged and its slider runs to the larger of the limit and that entry, with a hint that it is above the usual limit and used as entered; an amount the engine clamps (dependent care FSA, HSA) still starts at its entry held to the limit and its slider ends at the limit. With no slider touched, the next-year input equals the copy of 18.4 I5. None of the four 2027 limits is carried over (18.10.3), so none is marked provisional. 18.4 I5 now says the copy is the default and the sliders replace it (20.3 rule I9). Saved per year and exported under `you.nextYear`, `spouse.nextYear` and `nextYear.dcfsa` (format stays 1).

## 2026-12-16: Catch-up removed. The page no longer shows "Optional: fix the rest of <Y> too"

The owner asked to remove this section to keep the page simple. The page drops the closed fold in "Plan for next year", its pay stub boxes, its result, copy button and notes, and every hint, check and note that pointed at them (`docs/spec.md` 20.8.5). The page sends no `paystub` and, for the current year, no `withholdingPlan`. Engine support stays: section 16 (`planWithholding`), its vectors, the reference and the comparison sets are unchanged, so a later page can bring it back. Saved data and export files keep their pay stub fields: they load without error and are written back unchanged, but are never shown or sent, the same treatment `nextYear.checksBeforeChange` already gets (export format rule 9: fields are never removed). The format stays 1.

## 2026-12-16: Plan tax 1. The plan's "Tax for <Y + 1>" is the same kind of figure as the full breakdown

The owner saw the federal "Tax for <Y + 1>" in the plan's table differ from the federal income tax of the full breakdown. Cause: the table showed the plan's `tax` (20.6), which for federal is `fed_total_tax` minus the extra Medicare tax taken out of pay and the extra Social Security credit, the amount the forms must cover; the breakdown shows `fed_total_tax`. The state and local rows already showed the same keys as the breakdown. Choice (`docs/spec.md` 20.8.8 S28b): the cell shows the next-year call's `fed_total_tax` (per return for married filing separately), and "Taken out of pay" stays tax minus the after-change balance minus any direct payment, so it now includes the extra Medicare tax taken out of pay and every row and total still adds up. A note in "More" says so when it is not 0, and one line under the table says the plan uses next year's rules and expected pay, so it can still differ from this year's breakdown. Rejected: changing the breakdown, or the plan's `tax` in the engine; the engine's figure is right for what it is used for (the forms). Page only.

## 2026-12-16: New forms 18. The press copies the plan's lowered amount in until the plan asks for nothing

Owner report (from an audit): joint, New Jersey home, seven children aged 9, two New Jersey jobs at 150,000 (401(k) 20,000, health 6,000) and 100,000 (401(k) 20,000), 26 paychecks each. The press wrote $127 into Form W-4 Step 4(c), but the result listed "$126 per paycheck", and NJ-W4 line 5 also differed from its box; pressing again did the same. Cause: with two people sharing a tax, the call after the copy can split the leftover refund again and give a `DECREASE` of a whole dollar for one of them (NY10 item 3 allows it), and R6 lists that `write` in place of the box. Choice: 21.4 B3 now copies every `write` of that call into its box and runs again, until a call gives none (at most 20 calls; 9 is the most needed for 12 to 53 paychecks). The boxes and the listed entries then hold the same amounts, the result is the plan for exactly the boxes, and a second press gives the same boxes. Rejected: listing the box value when the change is within `tolerance`, because the result's numbers (the big answer, the table) would then describe the lowered amounts while the list shows the box, the same mismatch moved elsewhere. Page only; NY10 is unchanged (the harness checks calls 1 and 2; later calls repeat call 2's rule).

## 2026-12-16: Near zero

Owner goal: next year (2027) ends near zero owed or refunded with the forms "Work it out for me" fills. Audit: above the Form W-4 Step 3 income limit ($400,000 joint, $200,000 others) the button wrote Step 3 = 0 while the child tax credit only shrinks by $50 per $1,000, so seven children at $424,000 (one earner) left $15,350 of federal tax coming back that the plan could not lower. Owner: "I feel like my dependents number should be higher to pay less tax with my situation". Research: `research/38` (V1 to V24). Rules: `docs/spec.md` 21.3.1 steps 7 to 11, 21.4 B1, R9, R14, M5, 21.9 items 9 to 13, NY10 items 6 to 9, cases N5 to N11, 20.5.7. Federal only; no rule for New York or New Jersey allowances. No engine change, no new `PARAMS` value.

### 2026-12-16: Near zero 1. Step 3 holds the child credits the return expects, up to where the federal tax is even

Step 3 is at least the printed amount A_r (New forms 16, unchanged) and, when the plain forms take out too much federal tax, rises toward K_r = `fed_ctc_nonrefundable` + `fed_actc` of the next-year return: the largest whole-dollar amount up to max(A_r, K_r) that still leaves the federal `balance` at or below -M_r (Near zero 4). Sources: the regulation lets an employee take into account "Any credit under section 24(a) that the employee reasonably expects to be able to claim on the employee's income tax return for the calendar year for which the withholding allowance certificate is in effect" (V10 (b)(2)(iv)); the allowance is based on individuals for whom "there may reasonably be expected to be allowable a credit under section 24 (determined after application of subsection (j) thereof)" (V13 3402(f)(1)(C)); the 2027 form puts "other tax credits" in Step 3 (V1 page 4) and gives no amount above the limit and no instruction to enter 0 there (`research/38` 2.1); Pub 505 Table 1-2 lists "Child tax credit (including the additional child tax credit)" (V3), so the refundable part counts. Ceiling: entitlement on reasonable expectations (V11 (a)(2), V13 3402(f)(2)(A)) and the Estimator's "Entering a value higher than what the estimator recommends in step 3 may cause you to owe taxes" (V7). Less than K_r is allowed: "You may enter multiples of $500 up to the amount recommended by the estimator" (V7), and less takes out more. Consequences named by the sources (a new form within 10 days if credits fall by more than $500, V11 (b)(2)(v); the $500 penalty only with "no reasonable basis", V14) do not reach an amount the return itself computes.

Same rule for every status, per return: joint on the higher-paid job's form only ("Complete Steps 3-4(b) on Form W-4 for only ONE of these jobs", `research/37` answer b; an employee "must follow the instructions to the Form W-4", V9 (e)(4)), single and head of household on the filer's, married filing separately on each spouse's own form with that return's credit and balance. When the carrier's withholding before Step 4(c) reaches 0 (Worksheet 1A line 3c), the rest comes back; it is not moved to the other spouse's form.

Rejected: (a) keep 0 above the limit: the $15,350 case, against the forms' purpose "so that your employer can withhold the correct federal income tax" (V1, V2). (b) Always K_r above the limit: when the forms already need an extra, Step 3 only makes Step 4(c) larger by the same amount (the Estimator: Steps 3 and 4(c) "could be combined into one net amount", V7), so S_r stays at A_r there (case N9). (c) Replace the printed amount by K_r at or below the limit when K_r is smaller (credit partly unusable or refundable part limited): the form prints A_r, the owner chose it (New forms 16), and Step 4(c) already evens the year (case N11). (d) Size Step 3 to the whole excess, Pub 505 Worksheet 1-5 style: that route is written for "paydays ... remaining in 2026" and the Estimator for the current year; for a next-year form it is not established (`research/38` section 9 item 4), and it would offset the extra Medicare (Near zero 4).

### 2026-12-16: Near zero 2. Only the child tax credit and the credit for other dependents count

Every other credit the return computes stays out of Step 3: `fed_care_credit`, `fed_eitc`, and the Social Security credit. The Estimator says "step 3 can be used for any kind of tax credit" (V7), but the regulation treats every credit other than section 24 as an "estimated" item that "In no event shall ... exceed" the amount on last year's filed return plus "determinable additional amounts" (V9 (e)(1)); the page has no filed return and no rule for those amounts, and whether the cap applies to an Estimator-style amount is open (`research/38` section 9 item 3; 21.9 item 10). Section 24 credits have their own sentence with no such cap (V10 (b)(2)(iv)). These credits are already in the federal tax the plan covers (16.7.1), so leaving them out takes out more, never less. Rejected: counting the care credit as "any kind of tax credit": the only source for it is the Estimator FAQ, which the regulation's cap may limit.

### 2026-12-16: Near zero 3. The amount is found by calling the plan, not by subtracting the excess

S_r is defined as the largest whole dollar with b_r(v) <= -M_r, where b_r is the federal `balance` of a call with Step 3 = v and every other box as the button writes it. b_r never falls as v rises (Step 3 enters only Worksheet 1A line 3, 19.4 step 4), so the amount is unique and any search finds it; halving needs at most 16 calls for credits up to $32,767. Rejected: Step 3 = A_r + min(K_r - A_r, excess): the employer divides Step 3 by the table's pay periods (26) while the year may have 27 paychecks, and the dollar-rounding reading moves in whole dollars a paycheck, so subtracting can leave tax owed (case N8: $4,546 instead of $4,545 turns -455 into -442, past the extra Medicare; case N10 return A: $2,420 instead of $2,419 turns -6 into 8 owed). The probes read only boxes the button has just written, so a second press gives the same Step 3 and every later call of New forms 18 is unchanged; after S_r > A_r the federal tax has no `write`. NY10 holds as worded for any whole-dollar Step 3; items 6 to 9 check S_r's bounds, its maximality and that both builds find the same amount. 20.5.7 stays for copied forms: nothing in `research/38` states a decrease route for a next-year form, and the button's amount is a credits entry capped by the balance, not a decrease sized to it.

### 2026-12-16: Near zero 4. Extra Medicare taken out stays a refund

M_r = max(0, `fed_addl_medicare_withheld` - `fed_addl_medicare`) of the return is kept out of Step 3: S_r stops where the federal balance is -M_r. The employer must take it out "regardless of your filing status" and "cannot honor a request to cease withholding Additional Medicare Tax"; "You will claim credit for any withheld Additional Medicare Tax against the total tax liability shown on your individual income tax return" (V5, V6, V12). No source allows or forbids sizing Step 3 to offset it (`research/38` section 3 and section 9 items 1, 2; 21.9 item 9). Rejected: offsetting it, which would lower income tax withholding by a credit the regulation's chapter 24 rule does not name (V9 (c)(1) speaks only of chapter 24 withholding).

### 2026-12-16: Near zero 5. What the page says about a federal refund that remains

R9's federal line in "new" mode names the cause: the extra Medicare ("About $<m> of it is extra Medicare tax that an employer must take out of pay above $200,000 even when your return owes less of it; you cannot ask the employer to stop, so it comes back when you file."), credits paid back when nothing is taken out, Step 3 already at the full credit, or one dollar more leaving tax to pay. Rejected: one generic line, which did not say why the plan could not reach $0.

### 2026-12-16: Near zero 6. Step 3 notes above the limit

R14 no longer says "the form fills it in only when total income is $<L_r> or less" above the limit, since Step 3 can now be filled there; it says the credits shrink to $0, or that an extra on Step 4(c) is needed, or that only extra Medicare comes back. M5 above the limit says the form's amounts stop at the limit, the credits shrink but do not stop, the amount this page expects, and that federal rules let a person count the credits they reasonably expect (V10 (b)(2)(iv)).

## 2026-12-16: Simpler result

`docs/spec.md` 20.8.8 (S27 to S33) rebuilds the result of "Plan for next year" in both forms modes. The owner: "the plan for 2027 is still too long. it needs to be simpler. it needs to be clear what my tax refund/owed will be in 2028 with the generated numbers". The owner approved the mock `simple-plan-result-mock.html`; its numbers are invented. Page only: no engine change, no change to the input sent or the export format.

### 2026-12-16: Simpler result 1. One big answer, after the changes

The result opens with what happens at filing in <Y + 2> with the listed forms and payments: "About $0", "About $X back" or "About $X owed", and one sentence (S27). It is the sum of `balanceAfter`, the plan's own outcome after its changes, not `headline.kind` (which is the outcome if nothing changes) and not `headline.after` alone (which calls a refund up to `tolerance` "even"). So the big number is never "$0" while a tax still comes back; the sentence says when the refund is only the whole-dollar rounding. A `PAY_DIRECTLY` tax counts as paid (its `balanceAfter` is 0) and the sentence names the payment, so the person sees both the result and what it needs. "Owed" cannot occur under 20.5.3 to 20.5.5; the wording is there so a future rule can never be shown as "$0". Married filing separately shows one amount per return: two returns are settled separately, and adding them would hide that one spouse pays while the other gets money back.

### 2026-12-16: Simpler result 2. One small table that adds up

One row per tax with tax for <Y + 1>, taken out of pay after the changes, and the outcome in <Y + 2> (S28), each read from `tax`, `balanceAfter` and `directPayment`. Taken out of pay is `tax` - `balanceAfter` - `directPayment`, proved equal to the new `projected` for every status, so each row reads tax = taken out + paid directly + outcome, and the total row's outcome is the big answer. A tax paid directly says so on its row. Separate filing gets one block and one total per return, for the reason of item 1.

### 2026-12-16: Simpler result 3. What changing nothing would give stays, as one line

S9's sentence ("If you change nothing, ...") is still useful as the comparison and is kept word for word, as one small line under the table (S29). In "new" mode the boxes hold the new forms, so that number is not known and the line is not shown (R3's reason).

### 2026-12-16: Simpler result 4. Short form list, every box one click away

"new" mode lists only boxes that hold something to write: a chosen status, a checked box, an amount above $0, allowances above 0, and the plan's extra per paycheck even at $0, which is the line the person must change (S30). The full R4 to R7 list moves, unchanged, into a closed "Show every box" (S31), so nothing is lost. "current" mode's S10 list was already only the fields to change and keeps its content. The one-line Step 3 explanation (R14) and "Hand in every form listed" (R8) are short and stay.

### 2026-12-16: Simpler result 5. Notes go to "More"

Every line of 20.8.4, R9 and R13 moves into "More" under "Notes on this plan" (S32); the three-lines-in-view rule goes, since the owner found the result too long with three. Nothing is deleted. What the person must fill in (S12, R1, R10, R12, and the paychecks line of S11) stays in view, because without it there is no result.

### 2026-12-16: Simpler result 6. Phone width

The table has four columns at 360 px; tax names wrap and amounts never do, so nothing scrolls sideways (S33).

### 2026-12-16: Simpler result 7. The pay sliders stay as they are

Owner's added requirement: the Question 1 pay sliders (S4), with their minus and plus buttons and exact pay boxes, stay exactly as they are, in view, and the big answer, the table and the form list follow them at once. They are not moved into a fold. The page already recomputes the plan on every input, so this needs no new rule beyond saying so.

## 2026-12-15: Pay stub warning 1

Choice: "How often paid" alone is not an entry of "Optional: fix the rest of <Y> too". A person's section counts as started, a current-year pay stub is sent, the title counts boxes and the helper's warnings can show only when some other catch-up box holds an entry for that person (`docs/spec.md` 20.8.5 S22a, 18.5 C1). A lone "How often paid" is still saved, exported and restored unchanged, and is sent once another box is filled.

Why: the owner saw, for a couple with the section closed and untouched, the title "(2 boxes filled in)" and the warning "Your pay stub needs three entries before the plan can be worked out" under each person's paychecks left, with only "Twice a month" in each "How often paid": "I am getting a warning here even though I didn't fill out the optional section". The value came from saved data of the previous page version. In "Plan for next year" (2026-12-15, section 18) how often paid was a shared box, the plan's first question, and not a catch-up box (18.2; `isCatchUpId` matched only paychecks left, before a new form and so far), so choosing it there sent no current-year stub. "Plan for next year, simple view" (section 20) moved every pay stub box into the catch-up (S22) and made how often paid a catch-up box, so the saved choice alone started the catch-up: the stub had a frequency and nothing else, and the engine gave PW2. The page has no default for it (blank until picked) and no other control sets it.

Why only this box: the latest-paycheck and pay per paycheck boxes were also shared in section 18, but a carried-over amount there is a number the person sees typed in the section, and leaving it out would hide typed entries from the title count and from the warning that names what is missing. A choice in a pick list reads as a setting, not as filling the section in. Pay per paycheck has no default value (its salary figure is placeholder text). The title leaves a lone "How often paid" out of the count, so the count and the warnings always agree on whether the section is started.

## 2026-12-15: New forms worked out by the page

`docs/spec.md` section 21 adds a "Work it out for me" button to the plan for next year. The owner asked "can we add a button to fill out the w4 form with suggested values?" and "I don't need a real form. I just want you to calculate the answers instead of me". The button fills the forms boxes with a plain new form per person and the extra amounts the exact route already computes. `research/36` (M1 to M11) checked that every plain entry is one the forms let an employee make. The owner approved the mock `fill-forms-button-mock.html`; its numbers are samples.

### 2026-12-15: New forms 1. No engine change

The engine already returns, on the exact route, the value to write on each extra-amount line (`write`, 20.5.3) for whatever forms the boxes hold. A plain new form is a set of box values, so the button is page behavior: write the plain entries, read the plan's `write` values, write them in, run again. A new engine input or output would add a rule both builds must implement without adding a number neither already computes. What the button relies on (that the second run leaves nothing to owe through the forms) is a property of the existing outputs, so it is checked as invariant NY10 on both builds, not built a third time.

### 2026-12-15: New forms 2. The plain new form: the status from the return, everything else empty or 0

Each entry is one the form or its instructions allow (`research/36` section 5) and either matches the return or takes out more than the entry it leaves out, never less; the civil penalties reach only statements that reduce withholding (M5 page 9, M6, M8). Form W-4: Step 1(c) from the return status (M1 page 2), Step 2(c) unchecked with the adjustment in Step 4(c) (Step 2(b) and "Your privacy", M1 page 4), Steps 3, 4(a), 4(b) empty ("ONLY if they apply to you", M1 page 2; Pub 15-T, M3 page 3). Form IT-2104: "Married" for joint, "Single or Head of household" for single and head of household (M6, M7); married filing separately is left for the person, because no New York text names the box for a married person filing separately who is not legally separated (`research/36` 3.1). Lines 1 and 2 are written as 0: "If you want more tax withheld, you may claim fewer allowances" (M7), and a blank line on a filed form is not established. The "higher single rate" box is never chosen: M7's "should" for two earners under $107,650 is advice for accuracy, and the line 3 amount covers the same difference, as M7's own advice for $107,650 or more does. Form NJ-W4: line 2 box from the return (M10 page 1), no line 3 letter ("If you have chosen", M10; Rate A or B by box, M11 page 24), line 4 at 0. No New Jersey sentence allows fewer allowances than entitled; 0 is not forbidden and takes out more ("Entering a number on this line will decrease the amount of withholding", M10), so the rule uses 0 and the page says so (21.7 M3). Pay, paychecks, the IT-2104.1 percentages, the other-state answer and the split are facts or choices only the person can give, so the button never touches them. (Changed for the IT-2104.1 percentages by New forms 12 and 17, for the other-state answer by New forms 13 and 17, and for Form W-4 Step 3 by New forms 16.)

### 2026-12-15: New forms 3. Two steps on press; NY10 corrected for couples

Step 1 writes the plain entries and sets the mode; step 2 writes every `write` the plan gives for them and runs again. On plain entries every extra-amount line is 0, so the first run has no decrease and every `write` is a whole number of dollars; each line is read by one tax only, so writing one tax's lines changes no other tax. By NY6 the second run's balance is the first run's `balanceAfter`, between -`tolerance` and 0. The ruling expected every such tax to end `BALANCED` or `OVER_WITHHELD` `UNDER_A_DOLLAR`. That holds when one person per tax got a `write` (what is left is under one dollar a paycheck), but not for a couple: 20.5.4 splits the remainder again by the pay weights, not by what each person's rounding left, so one part can reach a whole dollar a paycheck and the second run gives a `DECREASE` (21.10, split arithmetic: paychecks 52 and 12, equal pay, `balance` 106 gives -58, then a $2 cut on the 12-paycheck person and -34). It still never owes, so the headline claim holds: with every tax on the exact route and none to pay directly, the second run's headline is never `OWE`. NY10 states the corrected set. The page lists any such `write` in place of the box value (21.6 R6), so no third run is needed. Worked cases N1 to N3 reuse 20.11 cases 3, 6 and 10b, where the plain entries change nothing 20.11 does not print; other combinations are left to the harness.

### 2026-12-15: New forms 4. A saved forms mode, "current" or "new"

The same boxes mean two different things: what is on the current forms (today) or what goes on new forms. The wording of the result depends on which ("If you change nothing" is wrong for new forms), and the page cannot tell from the values. So one saved value per year records it, set only by the button and by "Clear". Editing a box keeps the mode, because the person is adjusting the new forms. It is exported as `you.nextYear.formsMode`, one added optional field written only when "new"; old files load as "current", so the format stays 1 (CLAUDE.md rule 9). It is never sent to the engine (NP1). The "suggested" tags are not saved: they mark what the button wrote in this visit, and saving them would need a field per box.

### 2026-12-15: New forms 5. The result in "new" mode lists every entry to hand in

A person handing in a new form needs every entry, not only the changed line. So the result lists, per person and form, each line with its value, using the printed labels S7 and S10 use and `write` wherever the plan still gives one. A money line of 0 is "empty"; allowance lines show "0", because `research/36` 3.2 finds "write 0" settled and a blank line on a filed IT-2104 not established; NJ-W4 line 4 shows "0" too, so the list says what 21.7 M3 explains. The headline describes the forms as listed (`after`), so it stays right after the person edits a box. In "new" mode a tax that is not on the exact route shows no amounts: the simple route projects from the tax taken out under the current forms, which a new form replaces, so its numbers do not describe the new forms; the page says what is missing instead. `NO_EXTRA_ON_FORM` says the new form already takes out more, and that copying the current forms or claiming credits and allowances is the person's choice: entitlement to credits and allowances is not something the page asks.

### 2026-12-15: New forms 6. "Your forms", with the button at the top

The section now does two jobs, copying and working out, so its old title "For an exact plan: copy from your current forms" names only one. The owner-approved mock titles it "Your forms" with a sub-line for both, puts the button, its hint and "Clear" at the top, and keeps the copying intro under them. Pressing opens the section so the person sees what was filled. The "suggested" tag sits under the box because S7 keeps every label on one line at phone width (Simple plan 18); a tag beside the label would cut it short.

### 2026-12-15: New forms 7. Four notes in "More" for new forms

Each note covers something the plain form changes that the person may not expect, quoted from `research/36`. (1) The New York extra amount is extra withholding "under special agreement with your employer" (M6; M9 part P "If you agree"), so it can be declined, unlike W-4 Step 4(c) and NJ-W4 line 5. (2) With Step 2(c) unchecked, Pub 505 (2026) requires a new Form W-4 within 10 days after a raise of more than $10,000 at a second job when too little is withheld (M5 page 4); shown only for two people with a Form W-4. (3) New Jersey allowances at 0 (New forms 2). (4) A new form replaces the old one: stated for Form W-4 (M4 page 27, M5 page 6), not established for IT-2104 and NJ-W4, so the page tells the person to confirm with the employer. Placed in "More" because 20.8.4 keeps at most three lines under the result (Simple plan 18).

### 2026-12-15: New forms 8. Every unestablished point is listed with what the page does

`research/36` section 6 lists eight points no fetched source settles. Each touches the button, so 21.9 lists each with the page's handling: a choice left to the person, an entry that avoids the question (0 rather than blank), or a note in "More". Nothing is decided from a source that does not say it.


### 2026-12-15: New forms 9. Ask before replacing copied entries

Owner ruling. The button replaces every box it fills and the page keeps no copy, so a person who copied their current forms would lose them on one press. In "current" mode, when some box the button would fill already holds an entry, the page first asks "Replace the entries you copied with new forms worked out by the page?" with "Replace" and "Keep mine". In "new" mode the boxes already hold the page's own entries (or the person's edits of them), so pressing again refills without asking. Spec 21.4 B9.

### 2026-12-15: New forms 10. A changed filing status asks for a new press; other changes need nothing

Owner ruling. The boxes are not refilled by themselves (21.4 B7). Pay and paycheck changes need nothing: the result already lists the plan's new amount in place of the box value (21.6 R6). A changed filing status is different: the status boxes then hold the plain entries of the old status, which the plan cannot correct. So in "new" mode, when a status box that still has its "suggested" tag no longer matches the plain entry for the current filing status, the page shows above the result: "Your filing status changed. Press "Work it out for me" again." A box without its tag was chosen by the person, so it is left alone. Spec 21.6 R12.

### 2026-12-15: New forms 11. A second press keeps the separate-filing IT-2104 status the person picked

B1 as first written replaced every box, so for married filing separately a second press emptied the IT-2104 status the person had just picked (R10 asks for it), and the New York extra line could never be filled by the button: each press blanked the status that the New York write needs. B1 now keeps that one box when the person picked it (it has no tag), and empties it only while it still carries the tag of an earlier press (a joint "Married" left over after the status changed). Found while building the end-to-end test for a separate household.

### 2026-12-15: New forms 12. The button fills an empty IT-2104.1 percent box with 100

Owner report: "when I click the 'work it out for me' button it doesn't update my IT-2104.1 section". New forms 2 left the percent boxes untouched because the share of work done in New York is a fact only the person knows (M8; `research/36` answer 6). But the page counts all pay from a New York job as New York pay and all pay from a Yonkers job as Yonkers pay (the "Not covered" rows; Homes 4), so 100 is the only entry that agrees with the tax the page computes. It is also what an empty box already means to the calculation (20.4.1: blank and 100 both clean to 10,000, so no number of the plan changes; proof in 21.3) and what an employer does with no IT-2104.1 on file (M9 part I: withhold "on all wages"). An empty box after a press looked as if the button had skipped it. A value the person typed (no tag) is still their stated fact and is kept; a box still carrying the tag of an earlier press is refilled. Clear empties a percent box only while it carries the tag, for the same reason, which differs from the other boxes (Clear empties those whatever their tag): after a reload, when tags are gone, Clear keeps a 100 the button wrote, with the same plan as an empty box. The result lists the form: "not needed" at 100, and below 100 the person's own entry with the reason the plan may ask for more than the return needs (21.6 R7). The other-state question stays a fact the button does not guess (New forms 13 fills it only where this year's amount proves it). (Changed by New forms 17: every percent box gets 100 on every press and Clear empties it.)

### 2026-12-15: New forms 13. The other-state answer from this year's amount, only where certain

Owner question: can the question "Does your New York employer take New Jersey tax out of your pay?" (and its mirror) be worked out from earlier entries? 20.9 item 6 already says this year's amount settles it only when nobody on the return has that tax as a required tax. On a press, an empty or still-tagged answer becomes "No" when the return's "Tax already taken out" amount is 0 for every tax the question covers (every employer's part is then 0), and "Yes" when the amount is above 0, nobody on the return has the tax as required and only this person has it as optional (no other employer can have taken it). Everything else, including an empty amount, the default household with a New Jersey job beside the New York one, and two people who could each have had it taken out, is left for the person: the total cannot show whose employer took it. An answer the person chose is never changed. The result says in one line what a filled answer was based on (21.6 R13). Spec 21.4 B10 with its proof. (Changed by New forms 17: a proved answer replaces the person's own.)

### 2026-12-15: New forms 14. Form boxes named in words; Form W-4 Step 3 explained, not filled

Owner: "what about the dependents box? that seems to be missing from the federal W4", then "label the step boxes if possible to reduce confusion". The box was there as "Step 3", named by step number only because the 2026 heading "Claim Dependent and Other Credits" became "Credits" on the 2027 draft (18.9). Owner decision: every box in "Your forms" is named by its number followed by a few plain words taken from the printed form and true of both editions (`research/35` C1 to C3, `research/36` 2.1 to 2.3, `research/34` 2.5), for example "Step 3, dependents and other credits" (both editions have 3(a) children and 3(b) other dependents, and both add other credits) and "Line 5, extra amount" (NJ-W4 "Additional amount you want deducted from each pay"). The same name is used on the box, in the "new" mode list (21.6 R5) and in the "current" mode lines (S10), so a line has one name everywhere. On a phone the words sit under the number and may wrap; nothing is cut short. 18.9 and 20.8.2 S7 changed.

The ruling on Step 3 stays: the button leaves it empty (New forms 2; 20.5.7 shows no Step 3 route for the plan year). (Changed by New forms 16: the button fills Step 3 from the dependents; the explanation below is replaced.) In "new" mode, under Form W-4, the result says why: the federal tax the plan covers (16.7.1) is `fed_total_tax`, which already subtracts the child tax credit, the other-dependent credit and the refundable part for the dependents on the return (section 6), and X' keeps the dependents, so Step 4(c) is figured against a tax that already counts them (21.6 R14). The note that lowering federal withholding with Step 3 is not shown for the plan year stays.

The owner then read a "$596" next to Step 3 in "fix the rest of <year> too" as the page valuing his dependents. That amount is `step3_add` (16.7.6), set by the over-withheld amount and the paychecks left, not by the dependents. With the box now named "dependents and other credits" that reading gets likelier, so the advice adds once: "The amount to add is not what the credits for your dependents are worth: it goes on top of whatever Step 3 already holds, so that the remaining paychecks take out less." (16.14).

### 2026-12-15: New forms 15. One fixed amount per paycheck, as arithmetic in "More"

Owner: his payroll screen lets him set New York withholding as one fixed dollar amount per paycheck in place of the tables, and he asked whether he can use that. The plan already has the year's tax T for each tax and each person's paychecks P, so ceil(T / P) a paycheck covers the year. "How this was figured" lists it per state or local tax where one person has the form for that tax and P is known, with a reminder that a fixed amount does not follow a raise or a bonus. Not for federal: Form W-4 has no such entry (Step 4(c) is added to the computed amount). Not where two people have the form for the tax: the household tax cannot be divided between two fixed amounts without a rule. No engine change. Spec 20.8.6 S24a.

### 2026-12-15: New forms 16. The button fills Form W-4 Step 3 from the dependents on the page

Owner report, after pressing "Work it out for me" with 7 dependents entered: "the w4 dependents box is coming out to $0 when it should be much greater". Owner decision: the button fills Step 3 ("dependents and other credits") with the amount the form asks for, from the dependents already entered on the page. New forms 2 and 14 had left Step 3 at 0 and explained it; the plan was right (Step 4(c) covered the tax after the credits) but the form did not look like one a person with dependents would fill in.

`research/37` (Q1 = K4, Q2 = K5, Q3 = Pub 15-T 2027 web edition) settles what the form asks for. Both editions: "If your total income will be $200,000 or less ($400,000 or less if married filing jointly): (a) Multiply the number of qualifying children under age 17 by $2,300 [2026: $2,200] ... (b) Multiply the number of other dependents by $500" (Q1 page 2, Q2 page 1). Rulings, `docs/spec.md` 21.3.1 and 21.3.2:

- **The amount** is 3(a) + 3(b) for the plan year's edition, from the dependents as the next-year call sees them (X' keeps every dependent and age, 18.4 I5), 0 above the income limit (neither edition gives an amount there). Children are dependents under `childAgeLimit`, every other dependent counts under 3(b): the form's own split ("under age 17 as of December 31"; other dependents "for whom a child tax credit can't be claimed, such as an older child or a qualifying relative", Q1 page 4), and the one section 2 already uses for the federal credits. The form does not define "total income"; the page reads next year's `fed_agi`, which in this page's scope is Form 1040 line 9 ("total income"), because no input is a line 10 adjustment. Other credits (the 2027 Credits Worksheet, the 2026 "plus the amount for other credits") are left out: the entry is then at most what the form allows, takes out the same or more, and Step 4(c) is figured against the tax after every credit.
- **The numbers are data**: `PARAMS[year].paycheck.fed.w4Step3` with `perChild` (2026 $2,200, 2027 $2,300), `perOtherDependent` ($500), `childAgeLimit` (17) and `incomeLimit` (joint $400,000; single, head of household, separate $200,000), each with its source. No function of either build reads them; the page and the harness do, so no year comparison appears in code. The 2027 values come from the early release draft, so `provisionalItems` gains item 24 ("Form W-4 for 2027, Step 3: the amounts per child and per other dependent and the income limit are from the draft form"), as 18.10 lists carried-over values.
- **Which form**: "Complete Steps 3-4(b) on Form W-4 for only ONE of these jobs. Leave those steps blank for the other jobs. (Your withholding will be most accurate if you complete Steps 3-4(b) on the Form W-4 for the highest paying job.)" (Q1 page 2, Q2 page 1). One form per return: a joint couple's higher next-year pay (equal pay: "You"), the other form 0; single and head of household the filer. Married filing separately: each person's own form with the dependents on that person's return (`claimedBy`, default claimant), at the $200,000 limit. The form supports this: "these jobs" are those of Step 2, a person with more than one job or a joint couple who both work (Q1 pages 2 and 4), and a spouse filing separately with one job is neither.
- **20.5.7 stays.** It rules on a decrease amount added to a copied current form's Step 3, whose only source is Pub 505 for a 2026 form. The button's Step 3 is a new form's credits entry with the amount the form prints for its own edition; it depends on no balance or paycheck count, the engine still returns no `W4_STEP3` line for the plan, and Pub 15-T (2027) applies whatever Step 3 holds as "an annual reduction in the amount of withholding" (Worksheet 1A lines 3a to 3c, Q3), which is `fedPaycheck` 19.4 step 4.
- **NY10 holds as worded.** Step 3 is not a change line and enters no return value, and Step 4(c) is added after `fedPaycheck`'s max(0, ...), so both readings still move by exactly a whole-dollar change of Step 4(c). With Step 3 so large that the federal amount before Step 4(c) is 0, both readings equal Step 4(c) exactly, so the rerun still lands on `balanceAfter`; a tax with T <= 0 is `BALANCED` or `NO_EXTRA_ON_FORM`. Only call 1's plain entries change: the harness builds Step 3 by 21.3.1 from the input, its `PARAMS` and one `fed_agi` it reads from a first call (NY2 makes that value independent of the forms).
- **Page.** R14's "Step 3 is empty on purpose" sentence is replaced: the form that carries it lists "Step 3, dependents and other credits: $X"; a couple's other form lists "empty (it goes on only one form in a household, the higher-paid job)"; at 0 one sentence says whether no dependent is entered or the income is above the form's limit. Note M5 in "More" says what the amount is based on. A Step 3 the person typed is refilled by a press like every other box (B1). The age-group limit of S26 stays.

Worked case N3 now carries 4,600 on Spouse 1 (two children, age 9, `fed_agi` 176,000): its federal entries become exactly 20.11 case 10b's, so every number is that case's own; N4 shows the income limit on 18.14 case R6 with a child added.

### 2026-12-15: New forms 17. The button fills every form box, the IT-2104.1 percentages included

Owner report: he had typed 0 in "IT-2104.1 Part 1, share of work in New York State"; the button kept it (New forms 12 kept a percent the person typed), and the plan then put the whole New York tax on Line 3. Owner: "it should fill out every single form item including IT-2104.1 part 1". Rulings, `docs/spec.md` 21.3 and 21.4:

- A press sets every IT-2104.1 Part 1 and Part 3 box the page shows to 100 and tags it, whatever it held. 100 is the entry that agrees with the tax the page computes (New forms 12). A person whose work is really split edits the box after the press; the result then lists it as their own entry (21.6 R7, kept for that case). In "current" mode the existing question "Replace the entries you copied with new forms worked out by the page?" (B9) now counts a filled percent box, so a typed value is not lost without asking; in "new" mode the press refills without asking, as for every other box.
- The other-state answer: when 21.4 B10 proves an answer ("No" or "Yes" from this year's amount), it replaces the person's answer too and is tagged, since a different answer would contradict the amount the person entered; when it proves none, the person's answer is kept and an empty one stays the person's to give.
- The married-filing-separately IT-2104 status keeps its rule (New forms 11): the form does not establish the box, so a status the person picked is kept.
- Clear now empties the percent boxes like every other box it empties (and Step 3); it still empties the other-state answer only while it carries the tag, because an untagged answer there is one B10 kept. B4, B5, B9, B10, 21.8 and NP3, NP4 changed to match.

## 2026-12-15: Plan for next year, simple view

`docs/spec.md` section 20 replaces the page rules of 18.11 with a plan that asks two questions per person (pay next year, paychecks next year) and uses what the page already has: the income tax taken out this year (simple route, only while pay is unchanged) or the current form entries run through section 19 (exact route). The owner approved the layout and wording of the mock `w4-helper-simple-mock.html`; its numbers are samples.

### 2026-12-15: Simple plan 1. The plan is an engine output on the next-year call

The route choice, the section 19 calls and the field values are new rules; computing them on the page would leave them out of the two-build comparison. So the next-year call gains one input (`spouses[i].nextYear`) and one output (`nextYearPlan`), present only when the input is. With no `nextYear` the output is byte-identical (NY1), so section 18.3's "no new key" is narrowed, not dropped. The page still makes a second call; the engine stays pure.

### 2026-12-15: Simple plan 2. Invalid form entries are refused, not clamped

A negative or non-numeric form line would be a form the person does not have. Clamping it to 0 would plan from a guess. So an invalid entry marks that form unusable (NW4, `FORM_ENTRY_INVALID`) and the plan says which form to check. Prior amounts (`priorSalary`, `priorWithheld`) follow section 3's money rule, since they are this year's cleaned inputs.

### 2026-12-15: Simple plan 3. Question 1 sets salary only

The calculator has one job per person and no bonus or Social Security wage input; Social Security, Medicare and the state payroll amounts follow `salary` by section 7. 401(k), health and the other entries are dollar amounts, not percentages of pay, so scaling them with pay would be a guess. They are copied unchanged and the page says so.

### 2026-12-15: Simple plan 4. Paychecks are asked, 27 and 53 used as typed

Section 18.7 assumed N paychecks; the new plan asks. Pub 15-T Table 3 lists 12, 24, 26 and 52 only (`research/35` A1), and only every-two-weeks and weekly pay can give 27 or 53 paychecks in a year (`research/32` CHECK 6), so 27 and 53 use the 26 and 52 tables and count every paycheck. Any other count works for the simple route (it only divides) and is not covered by the exact one. Yearly pre-tax amounts are spread over the paychecks actually paid.

### 2026-12-15: Simple plan 5. The exact route wins when both are available

The simple route assumes next year takes out what this year did; at the same pay 2027 tables take out the same or slightly less (`research/35` answers 1 to 5). The exact route uses next year's tables and pay, so it is preferred.

### 2026-12-15: Simple plan 6. A joint couple needs the same route per tax

For joint, "Tax already taken out" is one household total; nothing says how much came from each person, and withholding is not proportional to pay. Splitting it by pay to mix one simple and one exact person would be a guess, so when one spouse's pay changes, a tax both have needs both spouses' forms. Separate returns mix freely (each has its own amount); a tax only one spouse has stays exact for that spouse. Section 16.7.4's split is still used, but only to divide a shortfall or excess, which Pub 505 leaves to the person.

### 2026-12-15: Simple plan 7. Where an employer may figure it two ways, use the smaller

Rounding federal withholding to the dollar is the employer's option (Pub 15-T K1 page 9); the IT-2104 "higher single rate" box has two readings (19.13 item 3); New Jersey cafeteria plans two wage bases (item 8). The plan counts the reading that takes out less, so it can only leave a refund, and the page states the most it can be (`readingGap`).

### 2026-12-15: Simple plan 8. The simple route never lowers a line

"What is there now minus $X" could ask for a line below 0, and the simple route does not know what is on each line. It reports the excess and points to the forms section. The exact route lowers an existing extra amount down to 0.

### 2026-12-15: Simple plan 9. Headline thresholds

Any amount owed counts (the plan can always add $1 a paycheck). A refund up to `tolerance` (the sum of paychecks minus one over the people who can take a change) is what the plan's own upward rounding leaves after an increase (16.11 invariant 4), so it reads "about even". Above that it is a refund.

### 2026-12-15: Simple plan 10. Federal Step 3 still not shown; Step 4(c) decreases are

`research/35` C1.4 shows a 2026 Form W-4 stays in effect for 2027 (Pub 15 2027 draft, K6 page 27) and Worksheet 1A reads every year's form (K1 page 10), which answers one of 18.9's two missing claims. The other remains: no 2027 Pub 505 tells a person to put a decrease on Step 3, and the 2027 draft W-4 frames Step 3 as credits. Lowering an existing Step 4(c) amount needs neither: the employer adds Step 4(c) to each paycheck (K1 page 4; C1.3 "mechanically exact"), so it is shown.

### 2026-12-15: Simple plan 11. Ask whether the employer takes the other state's tax out

No source says how much a New York-only employer takes out for New Jersey (19.13 item 6). Deriving it from this year's New Jersey withheld being above 0 is exact only when nobody on the return has New Jersey as a required tax; for the default household (joint, New Jersey home, one New York job and one New Jersey job) the total cannot show whose employer took it. So the page asks one question read off the pay stub. "No" counts 0, and if the employer starts taking some out the person gets a refund, never owes. "Yes" is not covered on the exact route.

### 2026-12-15: Simple plan 12. "Tax already taken out" must be whole-year amounts

The simple route projects next year from it, so the hint now asks for the year-to-date amounts on the last pay stub of the year or the W-2. A part-year amount makes the plan ask for more than needed, which comes back as a refund.

### 2026-12-15: Simple plan 13. Provisional item 22 reworded

`research/35` item 8 finds the 2027 Form IT-2104 posted, so provisional item 22 no longer says the form is not published. It now reads "IT-2104-I instructions PDF for 2027 not published; the 2027 form and its web instructions are used" (spec 18.10.10, 18.9). Both builds change the string. The 19.3 HSA example is corrected to 3,846 cents (both builders flagged the slip); functions that read a year's paycheck figures are always passed the year.

### 2026-12-15: Simple plan 14. A tax that does not apply shows 0 paychecks

The two builds were compared on 31,095 generated households. For a `NOT_APPLICABLE` tax one build put each person's Question 2 count in `people[i].paychecks`, the other 0; 20.4.3 said "every number 0" but 20.6 defined `paychecks` as P_i. Ruling: every number of a tax that does not apply is 0, the `paychecks` of its `people` rows included. Nothing is computed for that tax, so a count there would suggest a plan that does not exist.

### 2026-12-15: Simple plan 15. Only a blank choice is "not chosen"

The builds split on a form choice that is present but not a listed value (`w4.status` "Single", `otherStateTax` "no ", `true`): one reported `FORMS_MISSING`, the other `FORM_ENTRY_INVALID`. Ruling: the person made a choice, and it is not one the form has, so it is invalid (NW4 already fired for it) and the page says to check that form. Only a blank is not chosen. A group that is not an object stays "every entry blank".

### 2026-12-15: Simple plan 16. Check order: forms missing before paychecks not covered; person first

Worked case 14 (paychecks 10, no NJ-W4, New Jersey blocked by `FORMS_MISSING`) needs the forms-missing check before the paychecks-not-covered check, and both builds ran the checks as 1, 2, 4, 3, 5, 6, 7 of the old table. The table is renumbered to that order. With two people, both builds took the first person in spouse order who fails any check, then that person's first failing check; every worked case agrees with it (none has two people who both fail) and the joint swap invariant NY8 was already written for it. 20.4.3 now says so.

### 2026-12-15: Simple plan 17. The effect of an advised change is computed again, not added

Two findings had one cause. (1) In 68 households the federal `balanceAfter` of a decrease differed by $1: 20.5.4 subtracted the cut from the projection, which can go below 0 (case 16: no tax before Step 4(c), Step 4(c) 3.23, the dollar reading withholds 3.00, the cut of 3.23 left -598 cents for the year), and the builds rounded that negative amount differently (floor -496, toward zero -497). No employer's method withholds less than 0: Worksheet 1A lines 1i and 3c stop at 0 and line 4b is their sum with Step 4(c). The right answer is -502, which neither build gave. (2) NY6 (write the advice into the form, run again, get the predicted balance) failed in both builds for about 560 of 7,676 exact-route changes, mostly a Step 4(c) amount with cents cut to 0: under the dollar-rounding reading of 19.4 step 5, withholding does not drop by exactly the cut (case 17: a cut of 407.78 takes 408.00 off). A floor at 0 would fix (1) and not (2).

Ruling: the predicted effect of any advised change is found by calling the section 19 functions again with the new line under each reading and taking the smallest, as the projection itself does (20.5.1 x_ij(v), 20.5.4 steps 2 to 4). The cut rule is unchanged: cut_i = min(c_i, 100 x floor(x_i / P_i)). Proved in 20.5.1 and 20.5.4: the drop is between 100 x floor(cut / 100) and 100 x ceil(cut / 100), so the change never leaves an amount owed and the refund shown is the largest an employer's method can leave; a cut that would move nothing is `OVER_WITHHELD` `UNDER_A_DOLLAR`, so NY5's strict inequality holds. Only federal Step 4(c) cuts with cents can differ from plain subtraction: every New York and New Jersey line is added after all rounding, and whole-dollar changes (every increase, every cut that is not to $0) shift both federal readings exactly. So increases on both routes are unchanged, and no value of worked cases 1 to 15 changes. NY6 now states exact equality with its proof; the simple route is excluded from it because it has no form value to write.

Other differences in `tests/diff/report.md`: every remaining differing key (`headline.afterBack`) follows from the federal `balanceAfter` above. No other silence in section 20 was found.

### 2026-12-15: Simple plan 18. Page wording pass

The owner found the built step "way too wordy" and "very clunky and not simple". Page only; no engine output changes. (1) S7: each form is one even grid with one-line labels; the line's printed words move into the box as placeholder and title, and long choice words are shortened with the form's full words kept as the option's title, so no box is cut on a phone. (2) S9: when one tax is owed and another comes back, the headline is one sentence naming which ("owe about $14,088 in federal and New Jersey tax ... and get about $90 of New York State tax back"). (3) S11, S12: the over-withheld line no longer repeats the amount the headline already gives; the to-do texts point "above" to the fold that sits above the result, and the other-state item is a sentence, not a quoted question. (4) 20.8.4: at most three short notes under the result; S17, S19, S20 and the second sentence of S21 move to "More". S19 drops "cafeteria plans" and "higher single rate box" for "slightly different ways". (5) At 360 wide a step's warning badge no longer sits on its icon (CSS only).

## 2026-12-15: Employer withholding per paycheck

`docs/spec.md` section 19 adds pure functions for what an employer takes out of one paycheck (federal Pub 15-T Worksheet 1A; NYS-50-T Methods 2, 3 and 7 for New York State, New York City and Yonkers; the NJ-WT percentage method) for 2026 and 2027, from `research/35`, so the W-4 helper can later model next year's employer tables instead of assuming each paycheck repeats the latest one. Nothing uses them yet. Entries Paycheck 1 to 7 record the choices.

## 2026-12-15: Paycheck 1. Federal cents: exact lines, one rounding at line 4b

Pub 15-T gives no cent rounding for lines 2h, 3b, 3c; only an optional whole-dollar rounding of the tax. The function keeps every line exact and rounds the amount to withhold once, half up to the cent; the dollar option is a flag. Spec 19.4; open point 19.13 item 1.

## 2026-12-15: Paycheck 2. New York Method 3 when either the table or the annualized note says so

The table's last line and the "annualized net wages" note disagree by a few dollars at the Method 3 edge, in both directions. Both are instructions to use Method 3 and Method 3 has a "line 1 minimum" for the case the note does not reach, so Method 3 applies when either holds. Spec 19.5 step 4.

## 2026-12-15: Paycheck 3. New York and New Jersey cents: the product rounded half up

No publication states a cent rule. All 2027 New York State and City examples, the Yonkers nonresident examples and the six NJ-WT examples round the rate product to the nearest cent, and two ties ($95.625, $1.375) go up. The four examples that print other cents are listed as disputes with their arithmetic (spec 19.13).

## 2026-12-15: Paycheck 4. "Married, but withhold at higher single rate" uses the single tables and the single deduction

The box says single rate; no employer text says which deduction goes with it. The single Table B is used, the reading that treats the employee as single throughout. Open point 19.13 item 3, with its effect.

## 2026-12-15: Paycheck 5. New Jersey at a New York employer: not obligated when New York's table amount is at least New Jersey's, else the difference

NJ-WT page 8 (not obligated when the other state's required withholding is at least New Jersey's) and page 10 (reduce by the amount withheld for other states). Required is read as New York's table amount, withheld as what the employer takes out including IT-2104 line 3. Whether a New York-only employer does this at all stays open. Spec 19.10.

## 2026-12-15: Paycheck 6. Wage base: federal for New York, gross minus 401(k) for New Jersey

New York follows federal withholding wages (NYS-50 part E). New Jersey follows the return (section 4) and NJ-WT's "Amounts an employee takes out of cafeteria plans" line; the other cafeteria plan line is an open point. Spec 19.3.

## 2026-12-15: Paycheck 7. Yonkers nonresident by Method 7

Method 7 is the publication's exact calculation method; Method 8 (annualized) is also allowed and differs near the exclusion edges. Spec 19.8; open point 19.13 item 5.

## 2026-12-14: Next-year plan

`docs/spec.md` section 18 makes the W-4 helper's main view a plan for the year after the selected tax year, so new withholding forms can be handed in before it starts. The owner asked for it ("I feel like I want the w4 helper for next year, not this tax year so that I can update my witholdings") and for a simpler helper ("the w4 helper is very complicated. can we simplify it a lot?"). Entries 1 to 5 are decisions made by the owner or the orchestrator before the rules were written; 6 to 14 are choices made while writing them. Open points: spec 18.15. Research: `research/29` to `research/32`, `research/34` (2027 figures and forms, on branch `next-year-research`).

## 2026-12-14: Next year 1. The main view is next year's plan; the catch-up stays, closed

Decision (owner): the helper shows a plan for next year first. The existing plan for the rest of the selected year stays, in a closed section under it, labelled "Catch up for the rest of <year>". Spec 18.11 P13.

## 2026-12-14: Next year 2. 2027 with every published figure, the rest carried over and marked

Decision (owner): tax year 2027 is added to `PARAMS` with every figure published for it; a figure not yet published is carried over from 2026, and the plan is marked provisional with the carried-over list shown. The figure table is not part of this step: spec 18.10 is a placeholder to be filled from `research/34` when that file is complete. Spec 18.10 adds the key `provisionalItems` (plain words, read only by the page) so the list is data, not page code (hard rule 4). Research: `research/34` verdict ("Tax year 2027 cannot be added now with every figure sourced") and section 7.

## 2026-12-14: Next year 3. Two entries per person

Decision (owner): per person the plan asks only how often they are paid and, per tax, the income tax taken out of the latest regular paycheck. Pay per paycheck comes from the yearly salary as the page already does ("W-4 helper form simplified"); who takes the extra stays in Fine-tune. These are the same boxes the catch-up uses (spec 18.2 "shared boxes"), so no existing field changes.

## 2026-12-14: Next year 4. Two stated assumptions

Decision (owner): the plan assumes next year's income and household are what is entered now, and that each paycheck next year takes out what the latest one did until a new form starts. Each is one line on the page (spec 18.11 P2). Consequences written into the rules: the next-year input copies every entry except the year's withholding and Social Security totals (spec 18.4), and dependent ages are copied as sent, because the page sends one age per age group and cannot tell who crosses an age test (spec 18.15 question 2).

## 2026-12-14: Next year 5. 2027 is not a selectable tax year yet

Decision (orchestrator): 2027 is used only by the plan; the tax-year selector keeps 2025 and 2026 (roadmap item). Checked while writing the rules, not challenged: the page finds the plan year by adding 1 to the selected year and looking it up in `PARAMS`, which needs no year comparison, and saved data stays keyed by the selected year. With 2025 selected the plan is for 2026 by the same rule. Spec 18.1.

## 2026-12-14: Next year 6. A second calculation, no new output key

Choice: the page calls `computeTaxes` a second time with the next year and a built input, and reads that result's `withholdingPlan`. Section 16 runs unchanged on a whole year (spec 18.6 goes through every step). Rejected: computing the plan inside the engine's result, which would add a key, make one call compute two years and need an exception to section 16.11 invariant 1. The owner's rule "never allow breaking changes - ever" holds: no key, value or export field changes meaning; one export field is added (Next year 9). Spec 18.3.

## 2026-12-14: Next year 7. The next-year input

Choice: the next-year input is the current-year input with the year raised by one, the pay stub keys replaced, every `withheld` and `socialSecurityWithheld` removed, and everything else copied, including the separate-return dependent split exactly as the page sends it. Blank withholding makes the calculation assume the year's tax is paid, which is what the plan aims for (spec 16.6). The Social Security credit belongs to the year it was entered for and can only lower the tax to cover, so leaving it out can only make the plan take out more (spec 17.8). Spec 18.4, 18.5.

## 2026-12-14: Next year 8. The plan counts Table 3's paychecks, with no box

Choice: every person's paychecks in the year is Pub 15-T Table 3's count (52, 26, 24, 12). In 2027 a person paid weekly on Fridays gets 53, and one paid every two weeks from Friday, January 1 gets 27 (calendar check, spec 18.7). Counting the smaller number can only end in a small refund (one paycheck's withholding); counting the larger number when it does not come leaves that much owed. The rules already let a person enter up to 53 and 27 (Helper 10); the plan does not ask, to keep the form to two entries. Open for the owner (spec 18.15 question 3).

## 2026-12-14: Next year 9. Its own "paychecks before the new form starts" box

Choice: the catch-up's "paychecks before a new form starts" counts this year's paychecks; next year's first paychecks may also come before a form handed in now takes effect ("begin withholding no later than the start of the first payroll period ending on or after the 30th day", `research/29` 1e, W5 page 26). So the plan gets its own box in Fine-tune, saved per year and exported as `you.nextYear.checksBeforeChange` / `spouse.nextYear.checksBeforeChange` (format 1, field added). Blank means 0. Spec 18.11 P1, P14.

## 2026-12-14: Next year 10. The catch-up sends a pay stub only when a catch-up box is filled

Choice: the current-year calculation gets a pay stub only when one of the person's catch-up boxes (paychecks left, so far, this year's before-change count) holds an entry. Reason: the plan and the catch-up share boxes, and filling in the plan alone must not produce an incomplete catch-up result or any `withholdingPlan` key in the current-year result. Spec 18.5 C1.

## 2026-12-14: Next year 11. Penalty-free figure: next year's tax only, for now

Choice: the plan's penalty-free figure is section 16.8 on next year's tax and next year's parameters, as Helper 2 decided. Using the selected year's computed tax as "last year" is now possible without new inputs, but the 2027 penalty forms are not published, the prior-year line text is not in the repository, and the selected year's tax is an estimate, not the filed return. Spec 18.8; open question 18.15 question 1.

## 2026-12-14: Next year 12. W-4 lines named by step number only

Choice: the 2027 Form W-4 is a draft that renames Step 3 "Credits" (2026: "Claim Dependent and Other Credits") and keeps Step 4(c)'s wording (`research/34` 2.5, Y6, Y7). The page names "Step 3" and "Step 4(c)" without headings, which is right on both editions. The 2027 IT-2104 is not published; the page uses the 2026 form's line numbers. Both go in the provisional list while they last. NJ-W4 (1-21) is unchanged. Spec 18.9.

## 2026-12-14: Next year 13. The January note

Choice: the plan does not show "In January, give your employer a new form again", because its amounts are already for the whole year. The catch-up's January note now points to the plan: "In January, give your employer a new form again with the amounts of the plan for <next year> above." Reason: both plans give an amount to add to what is on the line now, and the plan starts from the latest paycheck before any catch-up change. Source of the original note: `research/29` 2a, W7 page 18. Spec 18.11 P13.

## 2026-12-14: Next year 14. Paying directly over a whole year

Choice: a pay-directly result in the plan says to pay with estimated payments during the year and that a payment counts from the day it is made, so paying everything at the end may still bring a penalty (`research/29` 3a, W9 page 1 "The penalty is figured separately for each installment due date"). The last due date is printed only when published; the page no longer falls back to "January 15" (the 2027 federal and New York dates are not published, and January 15, 2028 is a Saturday, `research/34` 2.5). Spec 18.11 P7.

## 2026-12-14: Next year 15. 2027 figures filled from research 34

Spec 18.10 is now the full `PARAMS[2027]` table, every value copied from `research/34` section 7 (round 2) with its status: final 62, unchanged by law 44, worked out from law 8 (the four federal Tax Computation Worksheets, the AMT 28% subtraction, the Schedule 8812 Part II-B threshold, the Social Security maximum and the last federal estimated payment date, each with its one-line derivation), carried over from 2026 24 (18 not published and not derivable, 6 not verified). Every derivable value was recomputed independently on 2026-12-14 and agrees with `research/34` (no row stopped). Keys that `research/34` has no row for are filled in the five rows of 18.10.8 with their basis (the care credit's second-step maximum, worked out from the statute quote in `research/34` 2.3; the three provisional flags; the New Jersey spouse exemption from N.J.S.54A:3-1; the other New Jersey status amounts carried over). The carried-over rows are listed on the page through the new key `provisionalItems` (22 strings, 18.10.10). `year` 2027 is accepted by both builds because `PARAMS[2027]` exists; the page does not offer it; 2025 and 2026 results stay byte-identical (18.10.11). Supersedes the "placeholder" part of Next year 2.

## 2026-12-14: Next year 16. Penalty-free figure: next year's values only

Ruling (orchestrator) on spec 18.15 question 1: the plan's penalty-free figure uses year Y + 1 values only, as Helper 2 does. There is no "last year's tax" route. Reason: the 2027 penalty forms are not published, the prior-year line text is not in the repository, and the selected year's tax is an estimate, not the filed return (spec 18.8). Kept on the roadmap.

## 2026-12-14: Next year 17. Children who move to an older age group are not modelled

Ruling (orchestrator) on spec 18.15 question 2: the plan copies each dependent's age as the page sends it (one age per group) and does not move a child into an older group. The assumption line on the page says so: "A child who moves into an older age group in <Y + 1> is not counted that way." Spec 18.4, 18.11 P2.

## 2026-12-14: Next year 18. No box for a 27th or 53rd paycheck

Ruling (orchestrator) on spec 18.15 question 3: the plan counts Table 3's paychecks (52, 26, 24, 12) with no box. Next year 8 explains why this can end only in a small refund. Spec 18.7.

## 2026-12-14: Next year 19. Check again after the first January paycheck

Ruling (orchestrator) on spec 18.15 question 4: employers' tables change in January (Pub 15-T 2027 is final with new amounts; New York's 2027 tables were revised for the rate cut, `research/34` 2.5, 4.1, Y8, Y29), so "each paycheck takes out what the latest one did" is approximate. The second assumption line adds: "Employers change their tables in January, so check again after your first paycheck in <Y + 1>." Re-planning from a 2027 paycheck needs 2027 as a selectable year with a catch-up: roadmap item. Spec 18.11 P2.

## 2026-12-14: Next year 20. Federal Step 3 is not shown for next year

Ruling (orchestrator) on spec 18.15 question 5: W-4 lines are named by step number only, and section 16's rule for older forms applies if it can be applied to a 2027 form without a new claim. It cannot. The rule ("If your W-4 is from before <year>, fill in a new <year> W-4 the same way and add the amount on Step 3", Helper 15) rests on Pub 505 (2026), which gives the decrease method for withholding "figured based on a 2026 Form W-4" (`research/31` 2.4), and on Pub 15-T (2026) Worksheet 1A, which reads Step 3 of "a Form W-4 for 2020 or later" (`research/29` 1c). For a 2027 plan it would need either that a 2026 form handed in now still sets 2027 withholding by the 2026 decrease method (no 2027 Pub 505 is published, `research/34` Y18, and `research/34` does not quote which editions the 2027 Worksheet 1A reads), or that the 2027 draft filled "the same way" gives the same Step 3 (it does not: $2,300 per child and a new Credits Worksheet, `research/34` 2.5). So the smallest safe rule, spec 18.11 P15: Step 4(c) increases are shown (Step 4(c) is worded the same on both editions); a federal decrease is shown as "about $X more than needed will be taken out", and the Step 3 route is marked as not shown for next year. The engine is unchanged (it still computes `W4_STEP3` and `step3_add`); the catch-up keeps the Step 3 notes. "Form W-4 for 2027 is a draft" is in `provisionalItems`.

## 2026-12-14: Next year 21. Dates: worked out from law, or none

Ruling (orchestrator) on spec 18.15 question 6: where `research/34` works a date out from law, it is used with status "worked out from law": the last 2027 federal estimated payment is due Tuesday, January 18, 2028 (IRC 6654(c)(2), 7503 and the District of Columbia's Martin Luther King, Jr. Day holiday on Monday, January 17, `research/34` 9.2). New Jersey's January 18, 2028 is printed on the published 2027 NJ-1040-ES (final). Where nothing fixes a date it stays null and no date is printed: New York (`nyLastDueDate`; the 2027 IT-2105 is not published). Spec 18.10.7, 18.11 P7.

## 2026-12-14: Next year 22. 2027 stays out of the tax-year selector

Ruling (orchestrator) on spec 18.15 question 7: 2027 is not added to the page's tax-year selector in this step (Next year 5 unchanged). Spec 18.1, 18.10.11.

## 2026-12-14: Next year 23. 2027 worked cases with full numbers

Spec 18.14 now works every case from the entries with the 2027 values of 18.10: the return, the payroll amounts and the plan (cases 1 to 9), plus seven plain 2027 returns (R1 to R7) for a bracket edge per status, the standard deductions, the child tax credit, the SALT cap and threshold (separate and joint), the Social Security wage limit, New Jersey payroll at the 2027 bases and a New York City resident. Each number was worked by two separate scratch scripts written from the spec (one following the form lines, one following the formulas), which agree to the cent. The old stage-input tax values (stand-ins) are gone. Spec 18.13 gains N10 (2025 and 2026 unchanged).

## 2026-12-14: Next year 24. Provisional warnings name the year computed

Ruling (orchestrator): the three "forms not yet published" warnings name the tax year being computed. For tax year Y with the matching provisional flag true the strings are `New York City Y tax is provisional: Y forms not yet published.`, `Yonkers Y tax is provisional: Y forms not yet published.` and `Provisional: NY Y forms not yet published; NY Y computed from enacted law.`, Y the four-digit year; for 2026 they are byte-identical to before. The minimum tax warning that names "the IRS draft 2026 Form 6251" keeps its text in every year, 2027 included, because the 2026 draft is the latest edition of that form that exists. Reason: both builds, working independently, reported that the rules gave only 2026 wording, so a 2027 calculation would otherwise print a wrong year. Spec section 6, 8A, 14, 18.10.8. Same day: the worked cases of 18.14 (1, 2, 4, R4 return A, R5) now add the standard deduction back on Form 6251 line 2a for a non-itemizer, as section 6 says (`research/09` section 5); no final value changes (the minimum tax stays 0).

## 2026-12-14: Next year 25. Shorter wording in the plan for next year

Ruling (orchestrator), after the owner found the page "way too wordy" and the helper "very complicated" (his purpose: "show at a glance your expected refund/tax owed and a W4 helper"). Box labels: one line "Income tax on your latest paycheck" over each person's tax boxes, which are labelled by tax name alone ("Federal", "New York State", ...), and "How often paid"; each box keeps an unambiguous accessible name per person in `aria-label`. The two assumption lines become "Assumes <Y + 1> looks like what you entered for <Y>." and "Assumes each paycheck takes out what your latest one did. Check again after your first <Y + 1> paycheck." The age-group sentence moves into "What this plan does not cover"; the sentence about employers changing tables moves into "How this is figured". Next-year plan lines drop the paycheck count (the plan covers the whole year): "You: Form W-4, Step 4(c): add $22 per paycheck to what is there now." "To what is there now" stays because it keeps an existing amount from being overwritten; the count per person moves into "How this is figured". Under the same accuracy rule as before (no caution that changes what the user types or writes is dropped, no instruction the rules do not give is added), the plan also drops the status tag on each tax heading (the line under it says what to do), and a federal decrease reads "<person>: about $X more than needed will be taken out in <Y + 1>." with "You get it back when you file." once per block, instead of "Federal: ... of your paychecks ..." per person. The catch-up keeps its wording, counts and tags included. Default-visible words in the next-year view (the screenshot households): couple 264 to 176, single 223 to 162. Spec 18.11 P1, P2, P3, P11, P15.

## 2026-12-14: Next year 26. The page builder's five readings, accepted

Ruling (orchestrator): the readings the page builder made where 18.11 was silent are accepted and written into 18.11. (1) The Step 3 note gives the reason "the <Y + 1> form is a draft and the IRS has not published its <Y + 1> instructions for it" only while `PARAMS[Y + 1].provisionalItems` is not empty; otherwise it ends at "not shown for <Y + 1>." (P15). (2) A couple on different pay schedules: the count sentence names each person's count (P8). (3) "Who takes the extra" is sent to the next-year call only when at least one person has a next-year stub (P16). (4) When no next-year plan can be worked out, the catch-up's January note keeps the section 16.14 wording (P13). (5) The spouse's clamp message for "paychecks before the new form starts" begins "Your spouse:" (P10).

## 2026-12-14: New Jersey property tax benefit needs property tax

Clarification, spec 9A: the New Jersey property tax deduction and the $50 credit both need `propertyTax` above 0 (Worksheet H starts from the property tax paid). The 2027 worked cases rely on it (no property tax, no credit). It writes down the rule `src/engine.js` already follows (`eligible` needs `propertyTax` above 0); nothing changes for 2025 or 2026.

## 2026-12-14: W-4 helper form simplified

The owner found the helper form too complicated. Each person now sees only how often they are paid, paychecks left this year and, per tax, so far this year and latest paycheck (2 boxes plus 2 per tax, down from 4 plus 2 per tax and the household's share choice). Pay per paycheck, paychecks before a new form starts and who takes the extra moved into one closed fold, "Fine-tune", whose summary counts the boxes with an entry ("Fine-tune: 1 changed") and which opens when one of its boxes gets a check, so a setting or a problem is never hidden. A blank "before" was already 0 and a blank share already split by pay. A blank pay per paycheck is now sent as the yearly salary divided by the paychecks per year of the chosen schedule (`PARAMS[year].withholding.periodsPerYear`, 52, 26, 24, 12, section 16.10), worked in whole cents and rounded half up to the cent by the page. Rounding in the page, not passing the plain quotient: the engine would round the quotient's shortest decimal string (section 16.2 "Cents"), which for a quotient on an exact half cent can land either side; whole-cent arithmetic makes the amount sent exactly the amount the hint shows, and exactly what typing that hint sends. A typed amount always wins. The figure is computed when the engine input is built and never written to the box, the saved data or the export file, so neither the export format nor `STORAGE_VERSION` changes, and older files with a typed amount keep it. With no salary or no schedule the box behaves as before. Every research 32 household typed salary divided by paychecks, and the page tests show each gives the same input and plan with the box left blank. The engine is unchanged.

## 2026-12-14: The comparison fails on any disagreement or invariant failure

`node tests/diff/run.js` (and its `--assemble` step in CI) exits 1 on any mismatching scenario, any crash, NaN, non-integer amount or missing key, and any invariant failure on either side, in every group: filing status, home, helper, extra Social Security, the New Jersey no-tax threshold, the New York 2026 gift floor option reruns and the engine invariants. Engine invariants 3b, 7a and 7b list expected exceptions, each with the rule behind it; there only an exception no known rule explains fails the run. Before, the run failed only when it crashed itself (for example the reference runner stopped), so a disagreement or a broken invariant passed CI and was seen only by reading `report.md`. Reason: CI runs the comparison on every engine change (now as four shards and one assemble job, `docs/architecture.md`), and a check that cannot fail does not guard anything. Turning it on exposed one wrong check, the next entry.

## 2026-12-14: New Jersey no-tax threshold check corrected

The comparison's invariant for the New Jersey no-tax threshold (entry 2026-12-09 below) now checks each NJ-1040 return at a New Jersey home on its own, each separate return by itself, against the threshold of its filing status (20,000 joint and head of household, 10,000 single and separate). Before, it used 20,000 for every status, added the two separate returns together, and also ran at New York homes, where the New Jersey return is the NJ-1040NR with other line definitions. So 6,149 of 73,188 households failed it in both builds, every one outside the rule it checks; the rule and both builds were right and the check was wrong. After the correction: 20,942 of 20,942 households hold in both builds (`tests/diff/report.md`, NJ no-tax threshold section).

## 2026-12-14: Extra Social Security from two or more employers

`docs/spec.md` section 17 adds one optional box per person for the Social Security taken out by all employers in the year, and from it the federal credit on Schedule 3 line 11. Entries 1 to 3, 8 and 9 record owner decisions; 4 to 7 record rulings on the open questions of `research/33` section 6; 10 to 12 are choices made while writing the rules, confirmed by the orchestrator on 2026-12-14; 13 is a ruling added the same day; 14 and 15 are rulings on two points where the comparison of the two builds found that section 17's text did not decide the outcome; 16 rules the open question left by 14. Research: `research/33` (source ids E1 to E50; `docs/sources.md` ids in brackets there).

## 2026-12-14: SS 1. One total box per person; blank changes nothing

Choice (owner): one optional money box per person, the year's Social Security taken out of that person's pay with every employer added (W-2 box 4 summed). Not one amount per employer, and no "more than one employer" tick (`research/33` Q2 listed both). Blank means the feature does nothing: the three output keys are left out entirely, so every existing result stays byte-identical, as with the helper's `withholdingPlan` key (Helper 8). Research: `research/33` E22 "Box 4-Social security tax withheld".

Confirmed (orchestrator, 2026-12-14), unlike every other output key, which always exists: the three keys exist if and only if at least one person on the household's returns has a given entry after cleaning. An entry of 0, or a negative entry set to 0, counts and gives the keys with value 0; an entry that cleans to blank (missing, `null`, `""`, any non-number) does not count. For married filing separately the keys then exist in the household values and in both returns' values, the return without an entry holding 0s. For single and head of household a Spouse 2 entry is never read, so it never makes the keys exist. Spec 17.6.

## 2026-12-14: SS 2. Federal only

Choice (owner): only the federal credit is computed. New Jersey's credit for unemployment, disability and family leave contributions over the maxima with two or more employers (Form NJ-2450) exists and is refundable, but is not computed; New York has nothing on the return. The page lists both as not counted. Research: `research/33` E28 "If you had two or more employers and you contributed more than the maximum amount ... you may be able to take credit for the excess withheld"; E45 "you may request each of your employers to adjust your contributions"; E43 "The maximum employee contribution for each covered employer in 2026 is $411.91".

## 2026-12-14: SS 3. The credit: entered amount minus the year's maximum, per person, never pooled

Choice (owner): credit = the entered amount minus that year's maximum Social Security tax, never below 0, figured for each spouse on their own and added on a joint return. The maximum is a year parameter next to the wage base: `payroll.ssMaxTax`, 10,918.20 (2025) and 11,439.00 (2026). Research: `research/33` E7 "You can take a credit on this line for the amount withheld in excess of $10,918.20" and "Figure this amount separately for you and your spouse"; E9 "you and your spouse must figure any excess Social Security tax or tier 1 RRTA tax separately"; E22 "For 2025, the amount should not exceed $10,918.20 ($176,100 × 6.2%)"; E23 "For 2026, the amount should not exceed $11,439 ($184,500 × 6.2%)". One line on the form for a couple (`research/33` Q4): the two amounts are added, the reading of example F5.

## 2026-12-14: SS 4. Ruling on Q1: count at most the maximum from any one employer

Ruling (owner): the calculator has one total per person and cannot see individual employers. The box's help text tells the person to count at most the year's maximum from any single employer, because what one employer took over the maximum is not claimable on the return and must come back from that employer. Supporting quote: `research/33` E7 (2025) "But if any one employer withheld more than $10,918.20, you can't claim the excess on your return. The employer should adjust the tax for you. If the employer doesn't adjust the overcollection, you can file a claim for refund using Form 843"; E8 (2026 draft) the same with $11,439.00. The federal text was found ambiguous: reading 1 caps that employer's amount at the maximum and still claims the rest (example F10: 2,000.00); reading 2 allows no line 11 credit at all once any one employer is over (F10: 0.00). Neither E7, E8 nor E9 ("you generally can't claim the excess") settles it. The help text follows reading 1, the one New Jersey states in so many words for its own credit (E28 "do not enter more than the maximum amount for that employer"). An entry that ignores the help text is used as entered: the engine cannot tell (spec 17.11 cases 9 and 10).

## 2026-12-14: SS 5. Ruling on Q3: the trigger is the withholding entered, not wages

Ruling (owner): the credit comes from the amount entered alone; salary, work state and the calculator's own Social Security figure are not read. Reason: the instructions name both conditions, "total wages of more than $176,100" and "the amount withheld in excess of $10,918.20" (`research/33` E7; E8 for 2026), and the box holds only the withheld amount. Since 6.2% of the wage base equals the maximum, an entry above the maximum implies wages above the base except when an employer used a wrong rate, which is the employer's to correct (E13 "you're the one who owes the underpayment"; E14 for over-collection). The calculator's salary is one total that the person may have entered for one job only; using it as a second gate would silently drop a real credit.

Confirmed (orchestrator, 2026-12-14): a person marked not working still gets whatever credit their entry gives. Their own Social Security figure is 0, so the second check note (SS 13) fires when the entry is above the maximum (spec 17.11 case 23).

## 2026-12-14: SS 6. Ruling on Q5: exact cents

Ruling (owner): the credit and the federal balance it changes are exact to the cent, never rounded to whole dollars. Reason: the maxima are printed in cents ("$10,918.20", "$11,439.00", `research/33` E7, E8, E22), box 4 is in cents, and rounding to whole dollars is optional on the return ("You can round off cents to whole dollars on your return and schedules. If you do round to whole dollars, you must round all amounts", E7 PDF page 23). Whole-dollar rounding of this one line would lose a 0.06 credit entirely (example F7). Consequence: `fed_balance` may carry cents; values are kept in integer cents and reported as a number only at the end (spec 17.5).

## 2026-12-14: SS 7. Below the maximum: no credit, and one check note

Choice (owner, with the note proposed while writing): an entry at or below the maximum gives a credit of 0 whatever the calculator's own Social Security figure is. One employer that took too much: not on the return, ask the employer (E7, E9, E14). Too little taken out: the employer owes it, nothing on the employee's return (E13 "Collecting underwithheld taxes from employees ... But you're the one who owes the underpayment"). A "check this" warning fires when the entry is above 0, below the maximum, and differs from the calculator's own figure (6.2% of the person's Social Security wages up to the base, in cents) by more than $1.00 (`SS_CHECK_TOLERANCE_CENTS = 100`). Reason for $1.00: employers round each paycheck to the cent, so a correct total differs by at most half a cent per paycheck (`research/33` F7 "the employer's per-paycheck rounding may differ by a cent", Q5); two weekly jobs are 106 paychecks, under 53 cents. The note catches a W-2 left out of the total, another box copied, or a typing slip, which are the likely errors in a single-total box. It never changes a number.

## 2026-12-14: SS 8. A refundable payment that moves only the federal balance

Choice (owner): one output per return, `fed_excess_ss_credit`, with per-person parts `_a` and `_b` in the style of `ss_a`, `fed_wages_a`. It lowers `fed_balance` by exactly the credit and changes nothing else: not total tax, payroll, take-home pay, the effective rate or any state number. Research: `research/33` E3 "Part II Other Payments and Refundable Credits" line 11 to line 15 "Enter here and on Form 1040 ... line 31"; E1 "33 Add lines 25d, 26, and 32. These are your total payments", "24 ... This is your total tax"; E25 lists it among "credits that are treated as payments". With federal withholding blank (assumed), `fed_withheld` keeps its assumed value and the credit shows as a refund of its own size.

## 2026-12-14: SS 9. Married filing separately: each person's credit on their own return

Choice (owner): each spouse's credit goes on that spouse's own return; the household value is the sum. Research: `research/33` E7 "Figure this amount separately for you and your spouse"; withholding belongs to the person it was taken from (`research/17` S3, as `withheld` for separate filers).

## 2026-12-14: SS 10. The helper counts the credit as withholding, in whole dollars rounded down

Choice: in the withholding helper the credit is subtracted from the federal tax to cover and added to "paid" in the penalty-free figure, like Additional Medicare withholding (Helper 16). Research: `research/33` E19 Form 2210 line 6 "Include the taxes withheld shown on the following lines. Form 1040 or 1040-SR, line 25d. ... Also, Schedule 3 (Form 1040), line 11"; E19 "For withheld federal income tax and excess social security or tier 1 RRTA, you are considered to have paid one-fourth of these amounts on each payment due date"; E11 (2026) expected withholding "includes excess social security and tier 1 railroad retirement tax you expect to be withheld". The helper works in whole dollars after its projection (Helper 9, 19), so the credit enters as floor(cents / 100): rounding down never shrinks a shortfall nor enlarges a Step 3 cut, so the plan still ends owing nothing and a decrease still never causes owing. Invariant 9 becomes "rounded up" by the same cents.

Confirmed (orchestrator, 2026-12-14): the helper uses the credit rounded down to whole dollars, F = floor(C / 100) with C the return's credit in cents, and never the cents value (spec 17.8; cases H1 to H3).

## 2026-12-14: SS 11. Input cleaning; no cap on large entries

Choice: a negative entry becomes 0 with a warning (as section 3 check 1); a non-number (string, boolean, object) is treated as blank with a warning, using the helper's terms of spec 16.2 because section 3 says nothing about non-numbers for the main inputs. The engine never caps the entry: three or more employers can legally reach two or three times the maximum, and no text gives a smaller ceiling. A 1e15 entry gives a refund near a quadrillion dollars, computed with exact integers (spec 17.5).

Confirmed (orchestrator, 2026-12-14): a non-number is treated as blank with a warning. The exact strings of both cleaning warnings are fixed in one table in spec 17.3 (W1 not a number, W2 negative).

## 2026-12-14: SS 12. Page: a folded "Less common situations" section and a new "not covered" list

Choice (owner): a new section, folded by default, on the "Taxes already paid" tab, holding the box for each person. The label and help text say the box is only for people with more than one employer in the year or who think the wrong amount was taken out, and to count at most the maximum from any one employer. The "not covered" item about extra Social Security from a second employer is replaced by items for New Jersey's and New York's payroll amounts with two employers, a single employer taking too much, and Social Security owed on tips or as a misclassified worker. The W-4 helper's note that "the plan does not count it" changes to say the plan counts it when entered. Exact texts: spec 17.10. Research: `research/33` section 8.

Confirmed (orchestrator, 2026-12-14): the "not covered" item starts `More than one employer per spouse, apart from extra Social Security`, with the parenthesis that follows it in spec 17.10.

## 2026-12-14: SS 13. A second check note: more taken out than the salary explains

Ruling (orchestrator): a second "check this" warning fires for a person when the entry is above the year's maximum (so a credit is given) and the calculator's own Social Security figure for that person (6.2% of their Social Security wages up to the wage base, in cents, the figure of SS 7) is below the maximum by more than the same $1.00 tolerance. Meaning: more was taken out than the salary entered can explain, so the salary may leave out a job. The salary should be the yearly total from all jobs, because it also changes the income tax, and the credit alone would not fix that. Same mechanism as SS 7: one engine string in `warnings` naming the person by spouse tag (spec 17.3 W4), a plain-words page rewrite (spec 17.10), numbers unchanged, the credit still given in full (SS 5). It can never fire with the SS 7 note for the same person: that one needs the entry below the maximum, this one above it. It fires for a person marked not working whenever the entry is above the maximum (own figure 0). Reason for the shared tolerance: the same per-paycheck rounding (SS 7); at a salary at or above the wage base the own figure equals the maximum and the note cannot fire. Worked cases: spec 17.11 cases 20 to 23.

## 2026-12-14: SS 14. Reporting a cent amount as dollars: the double nearest to c / 100, for any c

Ruling (orchestrator): a cent amount c that is not a whole number of dollars is reported as the IEEE double nearest to the exact rational value c / 100, round half to even, for every integer c of any size. The earlier text named the operation `Number(c) / 100` (JavaScript) or `float(c) / 100` (Python) and called it the same in both; it is not once c is too large for a double: for an entry near the largest double (1.7976931348623157e308 dollars), c is about 1.8e310 cents, JavaScript gives `Infinity` and Python raises. Ways to get the value without overflow or double rounding: JavaScript `Number(s)` of the decimal string of c with the point two digits from the right; Python `c / 100` on the integers (correctly rounded) or `float(s)`. For |c| below 2^53 the result is exactly what the old operation gave, so no smaller case changes. A whole-dollar amount stays an integer; above 2^53 it is the double nearest to that integer, and builds are compared by value, not by how each writes the number. Applies to `fed_excess_ss_credit`, its `_a` and `_b` parts and `fed_balance`. Entries stay uncapped (SS 11). Spec 17.5, cases 25 (1e307) and 26 (the largest double).

## 2026-12-14: SS 15. Invariant 11: the helper's large-extra warnings may change too

Ruling (orchestrator): with the credit, everything in `withholdingPlan` outside the federal plan of each return and the federal penalty-free figure is unchanged, except that warnings PW11 and PW12 may appear, disappear or change. The earlier wording said only the federal plan changes, but those two warnings add up each person's extra per paycheck across all five taxes, the federal one included (spec 16.7.9), so a change in the federal extra can change them. Spec 17.7 invariant 11.

## 2026-12-14: SS 16. A reported value above the largest double saturates

Ruling (orchestrator): all section 17 arithmetic stays exact in integer cents. When the exact value to report (c / 100) is larger in magnitude than the largest finite IEEE double (1.7976931348623157e308), or would round to an infinity, the reported value is the largest finite double with the sign of c (JavaScript `Number.MAX_VALUE`, Python `sys.float_info.max`). No reported value in section 17 is ever an infinity or NaN, and neither build may throw. Where 17.8 takes the helper's C from the reported double, it uses this saturated value. Reason: each person's credit is at most their entry and so always finite (SS 14), but a sum is not: a joint return with two huge entries, the household sum for married filing separately, or a huge credit plus a huge `fed_withheld` in `fed_balance`. Without a rule JavaScript `Number(s)` gives `Infinity` (written `null` by `JSON.stringify`) and Python `c / 100` raises. Capping the entry instead was rejected (SS 11). Invariant 3 (exact shift) is checked on exact cents; between reported values it is exact only below 2^53 cents. Spec 17.5 "Too large for a double", 17.7 invariant 3, 17.8, cases 27 to 29.

## 2026-12-13: Withholding helper

`docs/spec.md` section 16 adds the withholding helper (the page calls it the W-4 helper): from optional pay stub entries it says, per tax and person, what to add on Form W-4, IT-2104 or NJ-W4, or what to pay directly, plus a penalty-free figure. The entries below are the owner decisions (1 to 4), the defaults taken (5 to 8), the choices made while writing the rules (9 to 11), the corrections from the review of the research (12 to 18, 21), the exact-arithmetic ruling (19) and eight readings settled by comparing the two builds (20). Research: `research/29` (forms and methods), `research/30` (design options), `research/31` (review), `research/32` (official text for the last checks and 13 hand-worked households).

## 2026-12-13: Helper 1. Simple method: what is still owed, spread over the paychecks left

Choice (owner): for each tax, the year's tax from the existing calculation, minus what will have been withheld (withheld so far plus the current per-paycheck amount times paychecks left), spread over the paychecks left after a new form takes effect. This is Publication 505 Worksheet 1-5 applied to every tax (`research/30` Design A). No simulation of employer payroll tables (`research/30` Design B). Reason: it needs only what is on a pay stub, is the IRS's own method for a mid-year change, and works the same for New York and New Jersey, where the forms only take a dollar amount per paycheck. Research: `research/29` 2a, W7 page 18; `research/30` "Recommendation".

## 2026-12-13: Helper 2. Target: owe nothing; the penalty-free amount is a note

Choice (owner): the plan aims for a balance of 0 for each tax. The least extra that avoids the underpayment penalty is shown beside it as a separate figure. That figure uses only this year's tax (90% federal and New York, 80% New Jersey, and the small-balance floors), not last year's: the penalty test is "the smaller of" this-year and last-year amounts, so leaving out last year can only make the figure larger, never wrongly "safe". The last-year route would need last year's tax per jurisdiction and last year's income (the 110% switch above $150,000, $75,000 separate): at least three more inputs per return used nowhere else. Research: `research/29` 3a W9 page 1, 3b N12, 3c J5 page 3; `research/32` P1 Form 2210 line 9 "Enter the smaller of line 5 or line 8".

## 2026-12-13: Helper 3. A couple's extra is split by share of pay, with a control

Choice (owner): on a joint return, each tax's extra (or excess) is split between the two people in proportion to their pay for the rest of the year (pay per paycheck times paychecks left). An option, `withholdingPlan.extraShareA`, puts it all on one named person or gives a custom share. Separate returns each stand alone. Rounding: the smaller share is rounded half up to a whole dollar and the other gets the rest, so the two always add up exactly. Research: Pub 505 "divide it between the jobs any way you wish" (`research/29` 2a, W7 page 5); `research/30` decision 4.

## 2026-12-13: Helper 4. Too much withheld: a federal form entry only

Choice (owner): when the projection is above the tax, the federal plan gives a W-4 Step 3 entry by the Publication 505 decrease method. New York and New Jersey show only the amount over-withheld per paycheck, no form entry. Review correction: never suggest extra allowances on IT-2104 or NJ-W4 to cut withholding; both forms make the employee certify entitlement to the allowances, under penalty. Research: `research/31` 1.2 (IT-2104 "I certify that I am entitled to the number of withholding allowances claimed", "A penalty of $500 may be imposed"; NJ-W4 line 7 "Under penalties of perjury"); `research/30` "Accuracy limits".

## 2026-12-13: Helper 5. Too late in the year: an amount to pay directly, with the due date

Default taken: when no paycheck is left after a new form could take effect, there is no form entry; the plan gives the amount to pay directly as an estimated payment and the year's last due date (January 15 of the next year for every tax). "Too late" is decided by a count the person enters (paychecks before a new form could take effect), not by a date: the engine has no date input, an employer may apply a new W-4 sooner than the 30-day limit, and only the person knows their pay dates. Research: `research/29` 1e, W5 page 26 ("no later than the start of the first payroll period ending on or after the 30th day"); `research/31` section 3; `research/30` hard case 7; `research/32` CHECK 3 for the dates.

## 2026-12-13: Helper 6. Warnings when the extra is large

Default taken: a warning when the extra per paycheck is more than half of that paycheck's gross pay (`research/30` decision 7; a page choice, kept as the constant `HELPER_EXTRA_WARN_PERCENT`). Added while writing the rules: a second warning, which replaces the first, when the extra plus what each paycheck already withholds for income tax is more than the gross pay, saying to pay the rest directly. Amounts are never capped: capping would break the target of Helper 2. No official rule sets a limit or an order (`research/31` section 5 item 9; `research/32` CHECK 9).

## 2026-12-13: Helper 7. No 2027

Default taken: the helper covers 2025 and 2026 only, like the rest of the calculator. Superseded 2026-12-14: 2027 is used by the next-year plan (Next year 2, 5).

## 2026-12-13: Helper 8. All helper inputs optional

Default taken: every helper input is optional. With no pay stub entered, the result has no `withholdingPlan` key and every existing output is byte-identical (spec section 16.11 invariant 1; checked on every generated household, `docs/verification.md`).

## 2026-12-13: Helper 9. Form entries in whole dollars

Choice: an extra per paycheck is rounded up to a whole dollar; a Step 3 entry and every amount it removes are rounded down. Reason: every line accepts cents and none requires them, so whole dollars are valid; rounding up meets "owe nothing"; rounding down never makes a decrease cause an amount owed; a whole-dollar extra also survives an employer who rounds each paycheck to the dollar (Pub 15-T "You may also round the tax for the pay period to the nearest dollar"). Research: `research/32` CHECK 7; `research/29` 1c, W3 page 9.

## 2026-12-13: Helper 10. Paychecks left up to 53 and 27; Step 3 uses the employer's count

Choice: the person enters the paychecks actually left, up to 53 weekly, 27 every two weeks, 24 twice a month, 12 monthly. The Step 3 entry multiplies by Table 3's count (52, 26, 24, 12), which is what the employer divides by each period, so the cut per paycheck is exact in any year. Research: `research/32` CHECK 6; `research/31` M6; `research/29` 1c, W3 page 10.

## 2026-12-13: Helper 11. A joint return with a working person without a stub gets no plan

Choice: if a person on a joint return earns a salary but entered no pay stub, the whole return is `INCOMPLETE`. Reason: the projection is a sum over both people (Worksheet 1-5 line 4 adds all withholding); without one person's stub any shortfall would be wrong. Open for the owner to confirm (Open questions).

## 2026-12-13: Helper 12. New York penalty test combined across state, city and Yonkers

Review correction: the New York penalty-free figure is one test over New York State, New York City and Yonkers tax together: the floor is $300 times the number of those taxes the return has, and the 90% applies to the combined amount. Not one test per tax, as `research/29` had it. The plan itself stays per tax, because each form line is per tax. Research: `research/31` 1.1: IT-2105.9 (2025) "13 Multiply line 12 by 90% (.90)", "14 Income taxes withheld (from Form IT-201, lines 72, 73, and 74 ...)", "15 Subtract line 14 from line 12. If the result is less than $300, do not complete the rest of this form"; IT-2105.9-I line 15 "Multiply line e by $300".

## 2026-12-13: Helper 13. No form line where official text supports none

Review correction: a New Jersey resident whose only employer is in New York gets no NJ-W4 line; the New Jersey shortfall is paid directly (NJ-1040-ES). A New York resident whose only employer is in New Jersey gets no IT-2104 line; the New York shortfall is paid directly (IT-2105). A Yonkers worker who lives elsewhere gets no IT-2104 line 5; the plan says to ask the employer or pay directly. Research: `research/31` 2.1 (NJ-WT page 8 "You are not obligated to withhold New Jersey Income Tax if a New Jersey resident meets all three ..."; page 10 "An agreement in writing may be made"); 2.2 (NYS-50 part 3-B: out-of-state employers "are not required to withhold New York State, New York City, or Yonkers income taxes ... the employee may be required to make estimated payments of such income taxes using Form IT-2105"); section 5 item 4 (IT-2104-I names line 5 only for "Yonkers residents (line 5)").

## 2026-12-13: Helper 14. Yonkers residents: line 5 on its own

Review correction: an extra on IT-2104 line 3 does not raise Yonkers resident withholding, so a Yonkers resident's Yonkers shortfall goes on line 5 by itself, computed from its own shortfall. Research: `research/31` 2.3 (NYS-50 part 3-P "figure the amount that you would have withheld based on the number of exemptions claimed, then add the additional amount requested to this figure"; NYS-50-T-Y Method II step 5 "Multiply the result by 16.75% (0.1675)", the table amount before any extra).

## 2026-12-13: Helper 15. The Step 3 decrease method as written

Review correction: Publication 505 gives the Step 3 decrease for withholding "figured based on a 2026 Form W-4" (2025 edition: "a 2025 Form W-4"), not for any 2020-or-later form. The helper does not test that condition; the page states it. Research: `research/31` 2.4.

## 2026-12-13: Helper 16. Additional Medicare Tax counted once

Review correction: the federal amount to cover starts from the existing federal balance formula, `fed_total_tax` - `fed_addl_medicare_withheld`. Pay stubs show Additional Medicare withholding inside Medicare, not inside federal income tax, so the helper never adds it to its projection. Research: `research/31` 2.5; Pub 505 (2026) page 24.

## 2026-12-13: Helper 17. New Jersey penalty base is the tax before refundable credits

Correction from checking the penalty form (`research/32` CHECK 2): NJ-2210 line 1 is NJ-1040 line 50, the tax before the refundable credits, and line 2 counts those credits as paid. The first version of the rules used the tax after the credits, which was wrong whenever a New Jersey refundable credit is above 0 (`research/32` case 13: 378, not 462). Federal and New York bases were confirmed: Form 2210 line 4 is `fed_total_tax` exactly, with Additional Medicare withheld counted as paid; IT-2105.9 line 12 is the sum of the three New York tax keys.

## 2026-12-13: Helper 18. 2026 penalty values provisional

Choice: the 2026 federal and New York safe-harbour values carry a provisional flag (`safeHarbourProvisional`, shown in `penalty_free.provisional`) and a page note. Only an early release draft of the 2026 Form 2210 is posted, and the 2026 IT-2105.9 and IT-2105.9-I are not (404 on 2026-12-13). The 2026 New Jersey values are confirmed by the 2026 NJ-2210 and NJ-2210NR. Research: `research/32` section 1; `research/31` section 5 item 1.

## 2026-12-13: Helper 19. Exact arithmetic at any size

Ruling after the two builds were compared: every helper amount is computed in whole cents with exact integers of any size, from the cleaned inputs to the last output. No step may lose precision or fail to finish, however large a valid input is (a per-paycheck entry of 1e15 dollars is valid and must give the exact result). Outputs beyond the safe integer range are reported as plain numbers, the nearest representable value of the exact result; two builds agree when both report that same value. Evidence: the JavaScript build lost 1 to 3 dollars on `projected_withheld` when a per-paycheck entry was 1e13 dollars (a cents sum above 2^53) and did not return at 1e15; the Python build was exact. The engine now uses `BigInt` throughout the helper, and the generator includes a 1e15 per-paycheck case.

## 2026-12-13: Helper 20. Eight readings settled by comparing the two builds

Both builds took each of these readings independently, and the comparison confirmed them (27,768 of 27,768 helper households agree, `tests/diff/report.md`). Each is now written into spec section 16 as a rule.

| | Reading | Where | Basis |
|---|---|---|---|
| a | The "works but has no pay stub" warning fires for every person with salary above 0 and no stub, on every return that is not `NO_INPUT`, even when another person already made the return `INCOMPLETE` | 16.4 | the rules did not say whether the warning fires once the return is already incomplete; decided 2026-12-13 |
| b | A return whose only stub belongs to a person with no job is `NO_INPUT` | 16.4 | already in the rules ("not counting V1 persons") |
| c | `NOT_APPLICABLE` needs projected withholding of exactly 0 cents, so a tax that is not applicable with under 50 cents projected is `BALANCED` | 16.7.2 | already in the rules (P is in cents); the consequence is now stated |
| d | At a New Jersey home, the count of New York taxes for the penalty-free test includes New York State when any person on the return works in New York, whatever their stub or salary | 16.8 | the rules said "whatever their stub"; salary decided 2026-12-13 |
| e | The couple share is rounded to 4 decimals from its shortest decimal string, half up | 16.4 V8 | the rules said only "round half up to 4 decimals"; decided 2026-12-13 |
| f | The per-paycheck sum in the exceeds-pay warning includes entries for taxes the person neither owes nor may have withheld | 16.7.9 | already in the rules ("the five `withheldPerCheck` amounts") |
| g | A missing return value among those the helper reads counts as 0 | 16.7.1 | the rules were silent; decided 2026-12-13 |
| h | Money inputs become cents from the number's shortest decimal string, half up | 16.2 | already in the rules ("decimal value", Python `Decimal(str(x))`); the JavaScript side made explicit |

## 2026-12-13: Helper 21. What the helper does not cover

Review addition: six topics a careful preparer would expect get a page note and no computation: two employers and Social Security, Additional Medicare restarting at each employer, New Jersey withholding wages that differ from federal, withholding as a fixed amount (only an addition is allowed), claiming exempt, and years with 27 or 53 paydays (handled by Helper 10). Research: `research/31` section 3, M1 to M6; spec section 16.13.

## 2026-12-10: New York, New York City and Yonkers homes

`docs/spec.md` now covers households living in New York State, New York City or Yonkers (IT-201 with the city tax and the Yonkers surcharge, the New Jersey nonresident NJ-1040NR, and the resident credit IT-112-R), and Yonkers jobs for any household (Form Y-203; a New Jersey home then gets a second Schedule NJ-COJ). All four filing statuses, 2025 and 2026. New Jersey home results are unchanged except for the loop rule (Homes 25). The entries below are the choices made: owner decisions 1 to 4, technical readings 5 to 26, and the rulings made after the two builds were compared (folded into entries 2, 6, 7, 9, 10, 13, 14, 18, 20, 21, 23, 24, 25, 27, 28, 29). Hand-worked returns in `research/23` and `research/28` reproduce every form line under these rules.

## 2026-12-10: Homes 1. The New Jersey nonresident return uses the federal filing status

Choice (owner): NJ-1040NR is filed with the federal status, joint for a married couple filing jointly, even when only one spouse works in New Jersey. Reason: the common case, matches the federal choice, needs no second comparison. New Jersey would allow a separate nonresident return for the working spouse; it can be added later as a choice. Size: tens to a few hundred dollars a year, either way. Research: `research/20` section 6, S5 54A:8-3.1 b.

## 2026-12-10: Homes 2. No Treasury interest field yet

Choice (owner): all interest is treated as ordinary bank interest taxed by New York; the page says so next to the interest field at a New York home. Reason: a separate field needs new inputs and the federal side treats interest as one amount. Size: New York and city tax on Treasury interest, about $60 to $100 per $1,000. Research: `research/18` section 1, S2 lines 20 to 32.

## 2026-12-10: Homes 3. City and Yonkers withholding boxes only when they apply

Choice (owner): the page shows New York City and Yonkers withholding fields only when the home or a Yonkers job makes that tax apply. Withholding entered where no such tax is owed is refunded with a warning either way. Size: none (layout). Research: `research/19` S27.

## 2026-12-10: Homes 4. All pay from a Yonkers job is Yonkers pay

Choice (owner): a New York job marked "in Yonkers" counts all its wages on Form Y-203; no days-worked split (Y-203 Schedule A). Reason: the same simplification already used for New York and New Jersey jobs. Size: 0.5% of pay earned outside Yonkers, at most about $5 per $1,000. Research: `research/19` S23; `research/16` S7.

## 2026-12-10: Homes 5. 2026 New York care credit falls 0.0000025 per dollar

Choice: the 55% rate falls by 0.0000025 per dollar of income over $15,000, reaching the 4% floor at $219,000. Reason: the enacted text says "twenty-five hundred thousandths of a percentage point for each dollar", and the State Comptroller's SFY 2027 Executive Budget report (p.13 Figure 11) says "phased down to 4 percent for incomes of $219,000 or more"; its table (52.5% at $25,000, 33.8% at $100,000, 8.8% at $200,000) matches only this reading. Provisional only because no 2026 form exists. Size against the other reading (floor at $35,400): at $50,000 income and $6,000 of expenses, about $2,775 against $240. Research: `research/18` S17 (c-2)(E), worked example I.

## 2026-12-10: Homes 6. 2026 New York care credit details

Choice: money from a dependent care account is left out (statute (D)(ii)); separate filers get 0; the joint earned income cap is the lower earner, with no amount assumed for a spouse who does not work; the $20 high-income reduction steps per full $1,000 over $750,000; the credit is whole dollars. Ruling after the two builds were compared: the expenses and the dependent care FSA amount are rounded half up to whole dollars before any cap or rate, as IT-216 enters whole dollars (7 of 184,531 generated households had differed by $1). Reason: the statute where it speaks, the federal credit's pattern where it does not. Size: under $20 per reduction step and a few dollars of rounding; a non-working spouse makes the credit 0. Research: `research/18` S17 (C), (D), (3).

## 2026-12-10: Homes 7. Form Y-203 uses federal wages

Choice: Y-203 line 1 is the person's federal wages (box 1), not the W-2 local wages box. Reason: the form asks for wages as reported for federal purposes. Size: 0.5% of 401(k) and similar amounts, at most about $120 a person in 2025. Research: `research/19` S23; `research/16` S7.

## 2026-12-10: Homes 8. Yonkers surcharge floored at 0

Choice: when refundable New York credits exceed the tax, the surcharge is 0, not negative. Reason: the form describes a surcharge on tax and no instruction pays it back; PolicyEngine-US goes negative, which research classes as a tool defect (`research/26` excludes those 399 rows). Size: 16.75% of refundable credits above the tax, up to a few hundred dollars. Research: `research/19` S1 line 55, B1, implementation note 8; `research/21` section 6.

## 2026-12-10: Homes 9. Yonkers cap on a joint return applies to the return total

Choice: add both spouses' Y-203 tax, then cap at the return's resident surcharge. Reason: the resident surcharge is one figure for a joint return. Still open: Y-203-I applies the limit on each person's form and no example covers a couple (Open questions). Size: only when the cap binds; tens of dollars. Research: `research/19` S23 "Limitation on tax", B2.

## 2026-12-10: Homes 10. Yonkers cap applies to New Jersey residents

Choice: apply the cap, built from a resident-basis IT-201 made of values the New Jersey home return already has, with the resident credit (line 41) set to 0. Reason: Tax Law 1340 model local law section 2(c) and Y-203-I 2025 p.2 set no state-residence condition. Line 41 = 0 can only make the cap higher. Size: $0 to about $200 at low and middle incomes; `research/23` household (d) has 1,097 against 769 with the credit, neither binding. Research: `research/19` S23, B2; `research/16` S7, section 7; `research/23` observation 1 of households (b) and (d). Line 41 stays an open question.

## 2026-12-10: Homes 11. Two Schedule NJ-COJ when only part of the New York pay is Yonkers pay

Choice: the first schedule holds the income taxed by both New York State and Yonkers, with the New York tax on it and the Yonkers tax; the second holds the difference, the rest of the New York income, with its share of the New York tax. Each tax is prorated once by the GIT-3W p.7 rule. Never a Yonkers-only schedule. Reason: NJ-1040-I 2025 p.32 ("On the first schedule, include the income amount taxed by both jurisdictions. On the second schedule, include only the difference in the two amounts") and GIT-3W Example 9. Evidence: `research/28` built the forms by hand for a 2025 joint household with Yonkers pay of 140,000 and other New York pay of 95,000: Schedule 1 line 1 140,000, box 9a 8,463, credit 6,353; Schedule 2 line 1 95,000, credit 4,311; line 44 10,664; 0 difference on all 84 lines compared. Still open: Yonkers-taxed income measured before or after the Y-203 exclusion (Open questions). Research: `research/19` S25, S26, B3; `research/28`.

## 2026-12-10: Homes 12. IT-112-R column B uses federal wages

Choice: the New Jersey column of New York's resident credit is federal wages earned in New Jersey, not New Jersey's wage figure. Reason: the form excludes income taxed by the other state but not by New York. Size: a few dollars to tens of dollars. Research: `research/18` S13, S30.

## 2026-12-10: Homes 13. Printed lines on IT-112-R and IT-215

Choice: the New York earned income credit subtracts the resident credit from IT-112-R line 30, as printed, not the amount finally used. Ruling: IT-112-R line 26 is 0 when column A is 0 or less. Size: only when the final limit binds; a few dollars to tens of dollars. Research: `research/18` S9, S12, S13.

## 2026-12-10: Homes 14. Separate filers at a New York home: the pair choice weighs state, city and Yonkers tax

Choice: both spouses always file IT-201, so both itemize or neither; the choice is the lower total of state, city and Yonkers tax over both returns, tie to standard. Ruling: at a New Jersey home with a Yonkers job, the New York pair rule still compares New York State tax only. Reason: the city tax uses the same deduction. Size: up to hundreds of dollars. Research: `research/18` S2 line 34, S5; `research/16` S15.

## 2026-12-10: Homes 15. New York City care credit: expenses split equally

Choice: the young-child share of IT-216 line 23 over line 3a is taken as children under 4 over children under 13, assuming the one childcare total is split equally. Reason: no new input; the 4-decimal rounding is the form's. Size: up to the whole city credit when the split is uneven (federal AGI 25,000, state credit 1,000, all expenses for a 2-year-old and none for an 8-year-old: 750 by the form, 375 by this rule); only federal AGI of 30,000 or less with a child under 4. Research: `research/19` S4 Worksheet 2; `research/23` wording point 2.

## 2026-12-10: Homes 16. 2026 New York City values equal 2025, provisional

Choice: city rates by statute (Tax Law 1304 Table A and 1304-B: 2.7% x 1.14 = 3.078%); school credits, care table and earned income credit rates assumed unchanged; all marked provisional. Reason: no 2026 IT-201-I, IT-216-I or IT-270 is published. Size: unknown until the forms. Research: `research/19` S9 to S12, A1.

## 2026-12-10: Homes 17. 2026 elimination credit thresholds derived from CPI

Choice: 2025 values x 1.0265312, rounded half up. Reason: the law indexes them to CPI-U (September 2024 to August 2025 average 319.205 over 310.955, increase 2.6531%); the city has not published them. Size: the rounding choice moves a threshold by at most $1; the 2026 thresholds are $834 to $2,438 above 2025. Research: `research/19` S8 (B)(iii), A2f.

## 2026-12-10: Homes 18. New York City credits per return; elimination credit base

Choice: the school tax credit and the elimination credit use each return's own income and dependents (separate: each spouse's own); the elimination credit is figured on city tax after the city care and earned income credits, as the form's lines do. Ruling: the elimination credit's investment income limit uses the form's own lines (taxable interest, ordinary dividends, capital gain net income if above 0), each rounded as its form line. Size: at most $63 school credit per return; up to the elimination credit near a threshold. Research: `research/19` S1 line 69, S5 lines 6 to 10, S8.

## 2026-12-10: Homes 19. 2026 Yonkers rates

Choice: surcharge 16.75% and earnings tax 0.5%, from the 2026 withholding publication, marked provisional. Size: none if they hold. Research: `research/19` S19, S20, S21; `research/16` S20.

## 2026-12-10: Homes 20. NJ-1040NR uses the tax table and whole dollars

Choice: the New Jersey tax table below $100,000 (as on the resident return), and the prorated tax rounded to whole dollars. Ruling: line 41 is 0 when line 29 column A is 0 or less. Reason: reproduces the booklet's worked examples. Size: a few dollars. Research: `research/20` section 4, S1, S2.

## 2026-12-10: Homes 21. Rounding inside the New York worksheets

Choice: keep cents inside a worksheet; round each line entered on a form. Ruling: withholding with cents that feeds one form line (New York State, New York City, Yonkers and New Jersey into Schedule A line 5a) is added in raw cents and rounded once. Size: $1 to $2 per return. Research: `research/16` implementation note 6; `research/18` open question 6.

## 2026-12-10: Homes 22. New Jersey withholding with no New Jersey return is refunded

Choice: at a New York home, New Jersey withholding with no New Jersey worker is refunded in full with a warning. Kept different on purpose from the New Jersey home rule, where New York withholding with no New York worker shows as 0: at a New York home a wrong work state is likely, and showing the refund makes the entry visible. Size: the amount entered. Research: `research/20` section 1.

## 2026-12-10: Homes 23. Blank withholding uses the computed tax

Choice: a jurisdiction left blank on a return counts its computed tax after refundable credits, floored at 0, as state and local tax paid. Ruling: at a New Jersey home, New York City or Yonkers withholding entered counts on Schedule A line 5a and is refunded on the balance lines with a warning. Size: federal tax on refundable credits, at most a few hundred dollars and only for itemizers. Research: `research/18` S4 line 5; `research/19` S27.

## 2026-12-10: Homes 24. Unknown home and a Yonkers mark off a New York job

Choice: an unknown `home` computes as New Jersey with a warning showing the value; null or missing is New Jersey with no warning; `home` is matched exactly. A Yonkers mark on a job not in New York is ignored with a warning. Ruling: warning order is not part of the contract (tests compare sorted lists); new warning labels name "<tag> New York City withholding" and "<tag> Yonkers withholding". Reason: keeps old saved files valid. Size: none for valid input. Research: none (input handling).

## 2026-12-10: Homes 25. The federal and state loop: rules L1 to L8

Choice: the loop carries five values per return (New York State, New Jersey, New York City, Yonkers tax paid, and the federal care credit) in cents, stops at the first repeated state, reports the lowest-tax pass of a cycle that stays within $1 with no warning, and for married filing separately reruns each pair-choice combination fixed when the cycle is wider, with a warning; limit 100 passes (`docs/spec.md` section 1). The interim ruling to fix the pair choices after pass N and keep running was withdrawn before it shipped. Reason: the two builds agreed before only because their limits (50 and 60) were both even; under the new rule both builds' own pass functions give identical results on all 186,706 generated households whatever the limit. Measured effect on existing results: of 141,445 generated joint, single and head of household households, 23 lose the warning and 3 move by $1; of 45,261 separate households, 132 did not settle before, and of those 33 change total tax (from 172 lower to 534 higher) and 39 lose the warning. Research: `research/27` sections 1 to 5. Supersedes filing statuses entry 14.

## 2026-12-10: Homes 26. IT-112-R line 24 leaves out New Jersey tax on income New York does not tax

Choice: New Jersey tax x min(1, IT-112-R line 22 column B / NJ-1040NR line 29 column B). Reason: IT-112-R-I 2025 line 24 says to leave out "the tax on income that is taxed by the other taxing authority but is not taxed by New York State"; New Jersey taxes health premiums, health FSA, payroll HSA and dependent care FSA amounts that New York does not; the ratio is the instructions' own method for dual residents. Size: New Jersey's share of the excluded amounts, for example about 10% of the New Jersey tax when 10% of New Jersey wages are such amounts. Research: `research/18` S13; IT-112-R-I 2025.

## 2026-12-10: Homes 27. New York City school tax credit, rate reduction: income limit

Choice: IT-201 line 69a is 0 when the return's income (federal AGI; separate: each spouse's own) is above 500,000, as well as when line 47 is above 500,000; exactly 500,000 still qualifies. Reason: IT-201-I 2025 line 69a, "or your income (see below) is more than $500,000, you do not qualify to claim this credit". Found as the one class A item of the outside-tool comparison: 25 differences (15 in 2025, 10 in 2026) and 3 of 18 official school edges per status, all from the missing income test (`research/26` section 5). Size: up to about $1,134 of city tax for a return with federal AGI above 500,000 and line 47 at most 500,000.

## 2026-12-10: Homes 28. No New York State provisional warning on IT-201

Choice: for 2026 the calculation warns only for New York City and Yonkers (and for New York State on IT-203, as before); the page carries the New York State note for IT-201. Size: none (warnings). Research: none (design).

## 2026-12-10: Homes 29. Invariant wording

Choice: the Yonkers 0.5% bound is per person (Form Y-203 is per person), so a joint total may exceed 0.5% of combined wages by $1; city tax after the household credit and the elimination credit is never below 0, while total `nyc_tax` can be, because the other city credits are refundable. Size: none (test wording). Research: none.

## 2026-12-10: Homes 30. Dependents aged 4 or 5 are split out at a New York home

Choice: the page's "Under 6" group is sent at age 3; at a New York home the page also asks how many of them are 4 or 5 and sends those at age 4. Reason: the Empire State child credit pays 1,000 for age 3 or younger and 330 (2025) or 500 (2026) for ages 4 to 16, and the city care credit uses under 4; New Jersey home results do not change because both ages are inside every New Jersey and federal age test. The export format stays at version 1 and adds `dependents.age4to5` (`docs/export-format.md`). Research: `research/18` S6, S16.

## 2026-12-10: Alternative minimum tax leaves out the 2026 itemized limitation

Choice: follow the statute, not the IRS draft 2026 Form 6251. When a return itemizes, Form 6251 line 3 gets minus R, where R = Itemized Deduction Worksheet line 1 (the total before the limitation) minus Schedule A line 18; line 2a stays the full Schedule A line 7. Flag `PARAMS[year].fed.amtRemovesItemizedLimitation` (true in 2026, false in 2025, where no limitation exists), and a warning when the tentative minimum tax without the adjustment would exceed the regular tax (`docs/spec.md` section 6, row "AMT and the itemized limitation"). Reason: IRC 56(b)(1)(E) says "Section 68 shall not apply" to alternative minimum taxable income, Public Law 119-21 rewrote section 68 without touching that sentence, and the 2017 Form 6251 carried the same adjustment for the old limitation (line 6). The draft 2026 form starts from taxable income after the limitation and adds back only the taxes, so followed line by line it keeps R in; its instructions say nothing either way. PolicyEngine-US applies the rule; Tax-Calculator does not. Size: the tentative minimum tax falls by 26% or 28% of R, and by 1.5 times that inside the exemption phase-out; AMT falls by that much when it is owed, never below 0. Examples from `research/24`: household SG124 (single) -281, household S47 (joint) -4,565. Applies to every filing status, joint included, and only to 2026 itemizers above the limitation start who owe AMT. Research: `research/25` (verdict, rule, evidence 1 to 7; confidence 90%), `research/24` row 6 (as corrected by 25). Unresolved until the final 2026 Form 6251 is posted (Open questions).

## 2026-12-10: Filing statuses single, head of household and married filing separately

`docs/spec.md` now covers four filing statuses for New Jersey residents; joint results are unchanged. The 17 entries below are the choices made while writing those rules (owner decisions 1 to 4, technical readings 5 to 17). Each took the recommended option. Hand-worked returns in `research/22` reproduce every form line under these rules.

## 2026-12-10: 1. Yonkers earnings tax stays out of the filing status phase

Superseded by "New York, New York City and Yonkers homes" (Yonkers jobs are now covered). Choice: not covered; stays on the "Not covered" list until the New York City and Yonkers phase. Reason: it does not depend on filing status, needs a new work location and a days-worked split, and no outside tool checks it for New Jersey residents. Size: 0.5% of Yonkers wages after a $0 to $3,000 exclusion per person ($120 a year on $25,000, $400 on $80,000). Research: `research/16` S7, S20, S21, section 7; `research/21` section 5 item 5.

## 2026-12-10: 2. Who claims each child when filing separately

Choice: the page tries every split of the dependents and shows the cheapest; the engine called on its own gives each unassigned child to the spouse with the higher preliminary AGI (tie: Spouse 1). Reason: spouses may choose who claims each child, and the fallback follows the IRS tie rule. Size: usually under $100 a child; up to $2,200 a child near the $200,000 child credit phase-out, about $1,000 to $3,500 when the FSA spouse ends up with no child under 13. Research: `research/17` S2, S17 152(c)(4), proposal Q4; `research/14` S19.

## 2026-12-10: 3. Joint-account property tax, mortgage interest and donations split half each

Choice: half each by default, with a share field per item; the page says the official rule is "what you alone paid". New Jersey property tax is always half each by law. Reason: no IRS or New York text splits a joint-account payment; half each matches the one similar rule (medical bills). Size: the amount moved times the gap between the spouses' rates; $10,000 of property tax between 22% and 35% is about $1,300. Research: `research/17` answer rows 4 and 6, S1 Table 1, S26; `research/14` S21; `research/15` S1 line 40a.

## 2026-12-10: 4. One investment income share for all types

Choice: one percentage for interest, dividends and gains, default half each. Reason: most households hold joint accounts; five fields add work for few users. Size: the income moved times the rate gap; larger near the $125,000 separate investment income tax threshold. Research: `research/17` answer row 3, S3, S4, S20, proposal Q1.

## 2026-12-10: 5. Separate SALT halving rounds once

Choice: keep cents through worksheet line 9, halve, round half up once on line 5e. Reason: the spec rounds a form line once from raw cents. Size: under $1 of deduction, under $0.40 of tax. Research: `research/14` S9, S10, open question 3.

## 2026-12-10: 6. One New York return may itemize alone

Choice: a separate filer whose spouse has no New York return takes the larger of the New York standard and itemized deduction. Reason: Tax Law 615(b)(1) binds only spouses "both of whom are required to file". Size: up to 6.85% of (itemized minus $8,000) times the income percentage; about $820 on $20,000 itemized at 100%. Research: `research/16` S15 615(b)(1), S1 p.19, S4; `research/17` row 7.

## 2026-12-10: 7. New York pair choice minimizes New York tax

Choice: when both spouses file New York returns, both itemize or both take the standard deduction, whichever gives the lower combined `ny_tax`; tie to standard. Reason: the IT-203 instruction asks for the "greater tax benefit" on the New York return, and it keeps New York independent of New Jersey in the loop. Size: at most the New York difference; New Jersey credits back most of it. Research: `research/16` S1 p.19 line 33, S4 line 49.

## 2026-12-10: 8. 2026 New York tax table emulation for single, separate and head of household

Choice: tax at the band midpoint with the 2026 published whole-dollar schedule bases. Reason: the method reproduces every 2025 row of these columns. Size: $1 on some rows. Research: `research/16` S3, open question 1. Unresolved: the 2026 tables are not published (Open questions).

## 2026-12-10: 9. 2026 New York first worksheet uses the form's flat rate

Choice: the published 2026 worksheet (5.90% of taxable income for single, separate and head of household), not the statute's whole-dollar incremental benefit (567, 787). The joint 2026 rule made the same choice (5.40%, not 333), now confirmed by IT-2105-I (2026) in `tests/audit/parameter-audit-2026-12-10.md`. Size: $1 or less. Research: `research/16` S8, S12 (d-5), open question 2.

## 2026-12-10: 10. 2026 IT-196 itemized limitation thresholds reuse 2025

Choice: 340,700 single, 374,800 head of household, 204,400 separate, as joint reuses 408,850. Reason: the 2026 IT-196 is not published; replace when it is. Size: roughly $10 to $15 per affected itemizer if 2026 thresholds rise about 3%. Research: `research/16` S4 p.18, open question 4; `research/03` open question 3. Unresolved (Open questions).

## 2026-12-10: 11. Childcare costs and the dependent care FSA on separate returns

Choice: a field names the return the childcare costs belong to (default: the spouse claiming more children under 13, tie to the FSA spouse). When the FSA spouse claims no child under 13, the exclusion is lost and the whole FSA becomes that spouse's taxable wages (not forfeited). Reason: the money paid for real care, and the IRS example disallows the exclusion when the other spouse claims the child. Size: up to the full FSA times that spouse's federal plus New York rates, about $1,000 to $3,500. Research: `research/17` S2 Examples 6 and 7, S9, answer item 3; `research/14` S12, S25.

## 2026-12-10: 12. Allocated amounts round per spouse

Choice: each spouse's share is rounded to the cent on its own (the two may differ from the input by one cent); New Jersey line 40a = round half up of property tax / 2 on each return. Reason: giving Spouse 2 the remainder breaks the spouse-swap test. Size: one cent per amount, under $1 on any line. Research: `research/15` implementation note 6.

## 2026-12-10: 13. Unknown filing status means joint, with a warning

Choice: any other `filingStatus` value computes as joint and warns. Reason: only an unsupported year throws, and joint keeps every old input's meaning. Size: none (contract). Research: none (design).

## 2026-12-10: 14. A separate pair that does not settle

Superseded by Homes 25 (rules L1 to L8). Choice: at the iteration limit, freeze both pair choices as the last pass made them, run exactly one more pass, report it, warn once. Reason: deterministic in both implementations; 8 of 16,400 generated separate households differed by $1 when one build reported pass N and the other pass N+1. Size: a few dollars at most. Research: none (design).

## 2026-12-10: 15. 2026 federal amounts from IRS draft forms are used

Choice: use them, marked provisional in `docs/sources.md` (ids ending in `D`). Reason: each matches the enacted statute or the final revenue procedure by arithmetic. Size: none if the final forms match. Research: `research/14` "2026 basis by item", open questions 2, 6 and 7. Unresolved until the final forms (Open questions).

## 2026-12-10: 16. Household New York income percentage is null for separate

Choice: `ny_income_pct` is null in the household values and shown per return. Reason: the percentage belongs to one return and a combined figure matches no form; null keeps the key present. Size: none (display). Research: none (design).

## 2026-12-10: 17. New Jersey property tax choice follows Worksheets H and I

Choice: deduction when it lowers line 43 minus line 44 by at least $50 ($25 separate), exactly as the worksheets and the joint rule; the NJ child tax credit and care credit are not counted. Reason: the form's own worksheet, and joint results do not change. Size: up to one NJ child tax credit per young child ($200 to $1,250) or a care credit band step, only just above $80,000 or a band edge; `research/22` household 2 loses $186. Research: `research/15` S1 pp.29, 34, line 65; `research/22` household 2.

## 2026-12-10: Tax year 2024 removed

Tax year 2024 removed at the owner's request; the calculator covers 2025 and 2026. Supersedes the 2026-12-09 entry that added 2024.

## 2026-12-09: Health FSA limit is per plan year

Health FSA above the annual limit is no longer clamped; it is used as entered with a warning. Reason: the section 125(i) limit applies per plan year, and a non-calendar or short plan year can legitimately put more than one limit of salary reductions into one calendar year; the W-2 reflects what was withheld. Replaces the clamp from the health FSA entry below.

## 2026-12-09: Health FSA through payroll added

New per-spouse `healthFsa` input, treated exactly like section 125 health premiums: out of box 1, Social Security / Medicare and NY wages, kept in NJ wages (TB-39(R) example 2), no effect on state payroll bases. Salary clamp order becomes HSA, health premiums, health FSA, dependent care FSA, 401(k). Adds a warning when health FSA and HSA are both entered, since a general-purpose health FSA normally blocks HSA contributions.

## 2026-12-09: New York 2026 donations without the federal floor

Default of `ny2026CharityUsesFederalFloor` changed from true to false, and a missing option means false. Reason: Tax Law 615(a) freezes NY itemized deductions at pre-2017 federal law, and IT-196 line 16 copies federal Schedule A line 11, which is before the floor (`research/05`). Both values stay supported. Still unconfirmed (see Open questions).

## 2026-12-09: New Jersey $20,000 no-tax threshold

NJ gross income of $20,000 or less owes no NJ tax, so the NY credit is 0; refundable NJ credits still apply. The property tax deduction and $50 credit require gross income above $20,000. Evidence: N.J.S.A. 54A:2-4 and the NJ-1040 eligibility list (`research/13`). Previously not modelled.

## 2026-12-09: HSA through payroll added back

Employee HSA contributions through payroll are modelled, with self-only and family limits, the age 55 catch-up, a proportional family split that never exceeds the family limit, and a legal-limit clamp that runs before the salary clamp. NJ does not exclude HSA salary reductions from wages; NY follows box 1 (`research/12`). Employer and direct contributions stay out. Replaces the 2026-12-08 decision that removed HSA entirely.

## 2026-12-09: Dependent student flag at any age

The dependent `student` flag counts at any age, because the NJ $1,000 dependent-student exemption (under 22, full-time) has no minimum age (`research/04`). Replaces "student only when age 17 or older".

## 2026-12-09: Tax year 2024 added (superseded)

Year 2024 added with values from `research/10`. Superseded on 2026-12-10, when 2024 was removed.

## 2026-12-08: Schedule 8812 line 21 rounding

Line 21 (3+ children method) is built from each spouse's Social Security and Medicare amounts rounded to the cent as a W-2 shows them, then the single total is rounded to whole dollars once, as the worksheet reads. Replaces any per-spouse whole-dollar rounding inside line 21.

## 2026-12-08: Findings of the direct source audit

From the parameter audit: (1) the NJ Tax Table for $70,000 to $80,000 follows the cumulative brackets (subtract 1,155), not the printed 1,154.50, and the whole MFJ column must match the official table; (2) NJ EITC is always 40% of the federal EIC, replacing the flat $260 / $266 no-child amount, which only applies to filers failing the federal age test; (3) Form 2441 Part II earned income uses line 1z including line 26 benefits; (4) Schedule 8812 Part II-B uses Form 8959 line 7 and subtracts Additional Medicare withheld (`research/01` sec 3).

## 2026-12-08: Wage lines round raw sums; spouse swap symmetry

Every wage form line rounds the raw cents sum; per-spouse wage keys are display only and may differ from totals by $1. Reason: deriving spouse B as total minus rounded spouse A made results change when the spouses were swapped. Replaces the earlier subtract-from-total rule and the rule that per-spouse wages add up to the total.

## 2026-12-08: Adjudication of the first engine-vs-reference comparison

Round totals once, never their parts; keep cents in the capital gain worksheet except Tax Table lookups. Dependent care FSA above qualified expenses is forfeited (Form 2441 line 14), with a warning; line 26 benefits belong to the FSA spouse. Salary clamp order defined. `donation_savings` may be negative and is reported as computed.

## 2026-12-08: Research file 09 rules adopted

Interpolated or derived stand-ins replaced by verified rules: EIC table rule and Worksheet A, IT-216 tables, IT-215, household credit, Form 6251 line 2a, IT-196 lines 5 and 41, Form 8960 line 9b, NJ property tax eligibility, Form 2441 Part III. Dependent care FSA above the statutory limit is clamped. State payroll contributions use gross salary. Spouses assumed age 25 to 64.

## 2026-12-08: Contract clarifications after comparing the implementations

Defined `fed_charity_deduction` (amount actually deducted), reporting of Schedule A amounts when not itemizing, itemize only when strictly larger, assumed withholding floored at 0 (so refundable credits show as refunds), workState "none" means no salary, and `ny_credits` as credits actually used.

## 2026-12-08: First amendment to the initial spec

HSA removed (NJ treatment then unverified; later reversed, see 2026-12-09). Options fixed to the NY 2026 charity floor flag and the NIIT allocation, defaults confirmed. `ny_income_pct` is a fraction. Withholding is "assumed" only when both spouses leave a jurisdiction blank. Added per-state income keys and the "Where your income is taxed" table. The engine may return a `detail` object.

## 2026-12-08: Initial scope

Married filing jointly, both spouses NJ residents and NY nonresidents, W-2 wages plus investment income, payroll taxes, refund or balance per jurisdiction. Follow the forms line by line with half-up whole-dollar rounding and Tax Table emulation. Two independent implementations (JavaScript engine and a Python reference written from research only) compared by differential tests and external oracles.
