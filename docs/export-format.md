# Export file format

The calculator's menu has **Export** and **Import**. Export writes a JSON file with what was entered for one tax year or for every year that has entries. Import reads such a file back, shows what would change, and changes nothing until the person confirms.

## Rules that never change

1. `format` is a whole number. It only ever goes up by one.
2. There is never a breaking change. Fields are only added. A field is never renamed, removed or given a new meaning.
3. A missing field always means its default (listed below). Empty fields and defaults are left out of the file.
4. Field names are the calculation's own input names, grouped as `you`, `spouse` and household. They are never the page's element ids, so a redesign of the page never breaks an old file.
5. When a format change is ever needed, the page gets an upgrade step `upgrade[n]: format n -> n+1` (`FILE_UPGRADES` in `src/page.html`). Import runs every step from the file's format up to the current one. Format 1 has no steps.
6. A file whose `format` is higher than the page knows is refused: "This file is from a newer version of the calculator. Import it in the newest version."
7. Every file in `tests/export-fixtures/` named `format-N-*.json` is permanent. Tests import each one and compare with the expectations recorded in `format-N-expected.json` or in a later `format-N-expected-<topic>.json` beside it (the filing status fixtures use `format-1-expected-filing-statuses.json`, the New York home fixtures `format-1-expected-new-york-homes.json`, the W-4 helper fixtures `format-1-expected-w4-helper.json`, the Social Security box fixtures `format-1-expected-social-security.json`). Fixtures and expectation files are only ever added, never edited or deleted.

## Top level

| Field | Type | Meaning |
|---|---|---|
| `app` | string | Always `"tax-calculator"`. Any other value: the file is refused as not from this calculator. |
| `format` | integer | The format version, `1` today. |
| `exported` | string | The local date of the export, `YYYY-MM-DD`. Informational only. |
| `years` | object | One entry per tax year, keyed by the four-digit year (`"2025"`). Only years with something entered are written. |

A year the page does not offer (for example `2024` after support for it was removed) is skipped on import and named: "2024 is not supported by this version and was skipped". The other years still import.

## One year

Default means the value used when the field is missing. Money is a JSON number in dollars, cents allowed (`2500.5`). A money amount of `0` that was typed is written as `0`; an empty box is left out.

### Household setting

| Field | Type | Meaning | Default |
|---|---|---|---|
| `filing` | string | Filing status: `"joint"` (married filing jointly), `"separate"` (married filing separately), `"single"` or `"hoh"` (head of household). Any other value: that year is refused with "this calculator does not handle that filing status". | `"joint"` |
| `home` | string | Where the household lives all year: `"NJ"` (New Jersey), `"NY"` (New York State outside New York City and Yonkers), `"NYC"` (New York City) or `"Yonkers"`. Any other value: that year is refused with "this calculator only handles a home in New Jersey or New York". | `"NJ"` |

Both are always written, so a later version can add other values without changing the format. The values `"separate"`, `"single"` and `"hoh"`, and the homes `"NY"`, `"NYC"` and `"Yonkers"`, were added this way, still format 1: a file from before them only ever holds `"joint"` and `"NJ"` and imports exactly as before. A page from before the New York homes refuses a year with one of them and still imports the other years.

With `"single"` or `"hoh"` the page uses only `you`. Anything saved under `spouse` is kept and written to the file, so switching back to a married status restores it, but it never changes the result.

### Each person: `you` and `spouse`

| Field | Type | Meaning | Default |
|---|---|---|---|
| `you.work` / `spouse.work` | `"NY"`, `"NJ"` or `"none"` | Where the job is; `"none"` is not working | `you`: `"NY"`, `spouse`: `"NJ"` |
| `you.salary` / `spouse.salary` | money | Yearly salary before deductions | empty (0) |
| `you.k401` / `spouse.k401` | money | Pre-tax 401(k) contributions, not Roth | empty (0) |
| `you.healthPremiums` / `spouse.healthPremiums` | money | Own share of health insurance premiums, before tax | empty (0) |
| `you.healthFsa` / `spouse.healthFsa` | money | Health FSA set aside from pay, calendar-year total | empty (0) |
| `you.hsa` / `spouse.hsa` | money | Own HSA contributions from the paycheck (not the employer's). Not used while that person's `work` is `"none"`. | empty (0) |
| `you.age55` / `spouse.age55` | boolean | 55 or older (HSA catch-up). Only `true` is written. | `false` |
| `you.workInYonkers` / `spouse.workInYonkers` | boolean | The job is in Yonkers: all pay from it counts as pay earned in Yonkers. Used only while that person's `work` is `"NY"` and `home` is not `"Yonkers"` (a Yonkers resident owes the resident tax instead). Only `true` is written. Added with the New York homes. | `false` |

### Dependents: `dependents`

Counts of dependents by age at the end of the year, whole numbers from 0 to 20. Only counts above 0 are written.

| Field | Meaning | Default |
|---|---|---|
| `dependents.under6` | Under 6 | 0 |
| `dependents.age6to12` | 6 to 12 | 0 |
| `dependents.age13to16` | 13 to 16 | 0 |
| `dependents.age17to18` | 17 or 18, not in college | 0 |
| `dependents.college17to21` | Full-time college students, 17 to 21 | 0 |
| `dependents.college22to23` | Full-time college students, 22 or 23 | 0 |
| `dependents.other` | Other dependents (adults supported, students 24 and older) | 0 |
| `dependents.age4to5` | Of the children counted in `dependents.under6`, how many are 4 or 5. A part of `under6`, not added to it: `under6` keeps its meaning, so a page from before this field still counts every child. Used only while `home` is a New York home (New York's child credit changes at age 4); a value above `under6` is treated as `under6`. Added with the New York homes. | 0 |

### Household amounts

| Field | Type | Meaning | Default |
|---|---|---|---|
| `hsaCoverage` | `"family"` or `"self"` | Health plan coverage for the HSA limit: a family plan, or self-only plans | `"family"` |
| `childcare` | money | Childcare paid for children under 13 | empty (0) |
| `dcfsa.amount` | money | Dependent care FSA set aside from pay | empty (0) |
| `dcfsa.from` | `"you"` or `"spouse"` | Whose paycheck the dependent care FSA comes from | `"you"` |
| `interest` | money | Bank and bond interest | empty (0) |
| `ordDividends` | money | All dividends | empty (0) |
| `qualDividends` | money | The part of dividends marked qualified | empty (0) |
| `stGains` | money | Short-term profits from sales (held one year or less) | empty (0) |
| `ltGains` | money | Long-term profits from sales (held over one year) | empty (0) |
| `donations` | money | Cash gifts to charity | empty (0) |
| `propertyTax` | money | Property tax on the home | empty (0) |
| `mortgageInterest` | money | Mortgage interest | empty (0) |

### Taxes already paid: `withheld`

Yearly totals for the household from the last pay stubs. Empty means not entered, which is different from `0`: with nothing entered the page shows no refund or amount owed for that tax.

| Field | Type | Meaning | Default |
|---|---|---|---|
| `withheld.fed` | money | Federal income tax taken out of pay | empty (not entered) |
| `withheld.ny` | money | New York income tax taken out of pay. Not used while neither person works in New York. | empty (not entered) |
| `withheld.nj` | money | New Jersey income tax taken out of pay. At a New York home, not used while neither person works in New Jersey. | empty (not entered) |
| `withheld.nyc` | money | New York City income tax taken out of pay. Used only while `home` is `"NYC"`. Added with the New York homes. | empty (not entered) |
| `withheld.yonkers` | money | Yonkers income tax taken out of pay. Used only while `home` is `"Yonkers"` or someone's `workInYonkers` is used. Added with the New York homes. | empty (not entered) |

A value kept for a box that does not apply (for example `withheld.nyc` after moving the home to New Jersey) stays in the file and is restored when the box applies again, but it is never sent to the calculation.

### Filing separately only: `allocation`, `claimedBy` and `spouse.withheld`

Added with the filing statuses (format 1, added fields only). They are saved and written whatever the filing status, and used only while `filing` is `"separate"`.

| Field | Type | Meaning | Default |
|---|---|---|---|
| `allocation.investmentShareA` | number, 0 to 1 | Your share of interest, dividends and profits from sales (`0.5` is half). A value above 1 is kept as typed; the calculation caps it at 1 and says so. | empty (half each) |
| `allocation.propertyTaxShareA` | number, 0 to 1 | Your share of the property tax for the federal and New York deductions | empty (half each) |
| `allocation.mortgageShareA` | number, 0 to 1 | Your share of the mortgage interest | empty (half each) |
| `allocation.donationShareA` | number, 0 to 1 | Your share of the donations | empty (half each) |
| `allocation.childcareSpouse` | `"auto"`, `"you"` or `"spouse"` | Which return the childcare costs go on; `"auto"` is whoever claims more children under 13 | `"auto"` |
| `claimedBy.under6`, `claimedBy.age6to12`, `claimedBy.age13to16`, `claimedBy.age17to18`, `claimedBy.college17to21`, `claimedBy.college22to23`, `claimedBy.other` | `"auto"`, `"you"` or `"spouse"` | Who claims the dependents of that age group (the same names as `dependents`); `"auto"` lets the page try every split and keep the one with the lowest total tax. At a New York home, `claimedBy.under6` covers the children under 4. | `"auto"` |
| `claimedBy.age4to5` | `"auto"`, `"you"` or `"spouse"` | Who claims the children counted in `dependents.age4to5`. Used only at a New York home. Added with the New York homes. | `"auto"` |
| `spouse.withheld.fed` | money | Federal income tax taken out of your spouse's pay. With `"separate"`, `withheld` is your own pay only. | empty (not entered) |
| `spouse.withheld.ny` | money | New York income tax taken out of your spouse's pay. Not used while your spouse does not work in New York. | empty (not entered) |
| `spouse.withheld.nj` | money | New Jersey income tax taken out of your spouse's pay. At a New York home, not used while your spouse does not work in New Jersey. | empty (not entered) |
| `spouse.withheld.nyc` | money | New York City income tax taken out of your spouse's pay. Used only while `home` is `"NYC"`. Added with the New York homes. | empty (not entered) |
| `spouse.withheld.yonkers` | money | Yonkers income tax taken out of your spouse's pay. Used only while `home` is `"Yonkers"` or your spouse's `workInYonkers` is used. Added with the New York homes. | empty (not entered) |

### W-4 helper: `you.paystub`, `spouse.paystub` and `withholdingPlan`

Added with the W-4 helper (format 1, added fields only). The pay stub entries are each person's own in every filing status (unlike `withheld`, which is the household total). They never change the refund or amount owed shown elsewhere; the calculation uses them only for the plan of what to change on the withholding forms. A file without them imports exactly as before, with an empty helper. A page from before them skips them as unknown fields and lists them.

| Field | Type | Meaning | Default |
|---|---|---|---|
| `you.paystub.frequency` / `spouse.paystub.frequency` | `"weekly"`, `"biweekly"`, `"semimonthly"` or `"monthly"` | How often paid: every week, every two weeks, twice a month, every month | empty |
| `you.paystub.checksLeft` / `spouse.paystub.checksLeft` | whole number | Paychecks still to come this year after the latest pay stub. `0` is written when typed (no paychecks left). | empty |
| `you.paystub.checksBeforeChange` / `spouse.paystub.checksBeforeChange` | whole number | Of those, how many come before a new form could take effect | empty (0) |
| `you.paystub.payPerCheck` / `spouse.paystub.payPerCheck` | money | Gross pay on each remaining paycheck | empty |
| `you.paystub.withheldToDate.fed`, `you.paystub.withheldToDate.ny`, `you.paystub.withheldToDate.nyc`, `you.paystub.withheldToDate.yonkers`, `you.paystub.withheldToDate.nj`, `spouse.paystub.withheldToDate.fed`, `spouse.paystub.withheldToDate.ny`, `spouse.paystub.withheldToDate.nyc`, `spouse.paystub.withheldToDate.yonkers`, `spouse.paystub.withheldToDate.nj` | money | Income tax taken out so far this year, per tax, from the latest pay stub (the year-to-date column). Empty is different from `0`. | empty |
| `you.paystub.withheldPerCheck.fed`, `you.paystub.withheldPerCheck.ny`, `you.paystub.withheldPerCheck.nyc`, `you.paystub.withheldPerCheck.yonkers`, `you.paystub.withheldPerCheck.nj`, `spouse.paystub.withheldPerCheck.fed`, `spouse.paystub.withheldPerCheck.ny`, `spouse.paystub.withheldPerCheck.nyc`, `spouse.paystub.withheldPerCheck.yonkers`, `spouse.paystub.withheldPerCheck.nj` | money | Income tax taken out of the latest regular paycheck, per tax | empty |
| `withholdingPlan.extraShareA` | number, 0 to 1 | Joint only: your share of each extra amount when both of you add to the same tax (`1` all on you, `0` all on your spouse). The page shows it as "Split by pay", "All on you", "All on your spouse" or a percentage you choose. A value above 1 is kept as typed; the calculation caps it at 1 and says so. | empty (split by pay) |

**Since 2026-12-16 the page no longer shows or sends the pay stub fields** (the "Optional: fix the rest of <year> too" fold was removed, `docs/spec.md` 20.8.5). They keep their meaning in this format: a file with them imports without error, they are kept in saved data, and the page writes them back to the next export file exactly as they were. Before that date the page sent a pay stub only for someone who works, and only the taxes that can apply to that person's job and home. `withholdingPlan.extraShareA` is still read and written. Since 2026-12-18 (`docs/spec.md` 20.8.12 AR3, AR4) the page no longer shows or sends it; a file with it imports without error, and the page keeps it and writes it back unchanged.

With the first plan for next year (`docs/spec.md` section 18), `frequency`, `payPerCheck` and `withheldPerCheck` also fed that plan. From the simple plan (section 20) until 2026-12-16 every pay stub entry fed only the "Optional: fix the rest of the year too" fold; since then none is sent (see above), and every one, `frequency` included, is kept and exported unchanged. Added with the plan for next year (format 1, added fields only; a file without them imports exactly as before, and a page from before them skips them as unknown fields and lists them):

| Field | Type | Meaning | Default |
|---|---|---|---|
| `you.nextYear.checksBeforeChange` / `spouse.nextYear.checksBeforeChange` | whole number | Paychecks next year paid before the new form starts | empty (0) |

Since the simple plan for next year (`docs/spec.md` section 20), `nextYear.checksBeforeChange` is kept in the file and restored, but no longer sent: the plan counts every paycheck from the first one. The pay stub fields above keep their meaning and are kept the same way since the catch-up was removed (2026-12-16). `withholdingPlan.extraShareA` keeps its meaning; since 2026-12-18 it is kept and written back but no longer shown or sent (20.8.12 AR3).

### Plan for next year: `you.nextYear` and `spouse.nextYear`

Added with the simple plan for next year (format 1, added fields only). Each person's own in every filing status. All are saved with the selected year's entries and describe the following year. A file without them imports exactly as before, with an empty plan. A page from before them skips them as unknown fields and lists them. An empty field means the box is empty; for a form line that means the line is empty on the form.

| Field | Type | Meaning | Default |
|---|---|---|---|
| `you.nextYear.pay` / `spouse.nextYear.pay` | money | Expected pay for the next year. Written only when it differs from this year's `salary` | empty (same as this year) |
| `you.nextYear.paychecks` / `spouse.nextYear.paychecks` | whole number, 1 to 366 | How many paychecks the person gets in the next year | empty |
| `you.nextYear.w4.status` / `spouse.nextYear.w4.status` | `"single"`, `"joint"` or `"hoh"` | Form W-4 Step 1(c): "Single or Married filing separately", "Married filing jointly or Qualifying surviving spouse", "Head of household" | empty |
| `you.nextYear.w4.step2` / `spouse.nextYear.w4.step2` | `true` or `false` | Form W-4 Step 2(c) box checked | empty (not checked) |
| `you.nextYear.w4.step3` / `spouse.nextYear.w4.step3` | money | Form W-4 Step 3 as it is now. The entries the page works out hold the amount the form gives for the dependents (`docs/spec.md` 21.3.1), saved like a typed amount once the person edits a form box ("new" mode) | empty |
| `you.nextYear.w4.step4a` / `spouse.nextYear.w4.step4a` | money | Form W-4 Step 4(a) as it is now | empty |
| `you.nextYear.w4.step4b` / `spouse.nextYear.w4.step4b` | money | Form W-4 Step 4(b) as it is now | empty |
| `you.nextYear.w4.step4c` / `spouse.nextYear.w4.step4c` | money | Form W-4 Step 4(c) as it is now | empty |
| `you.nextYear.it2104.status` / `spouse.nextYear.it2104.status` | `"single"`, `"married"` or `"higherSingle"` | Form IT-2104 status box: "Single or Head of household", "Married", "Married, but withhold at higher single rate" | empty |
| `you.nextYear.it2104.line1` / `spouse.nextYear.it2104.line1` | whole number | Form IT-2104 line 1 (allowances) | empty |
| `you.nextYear.it2104.line2` / `spouse.nextYear.it2104.line2` | whole number | Form IT-2104 line 2 (New York City allowances) | empty |
| `you.nextYear.it2104.line3` / `spouse.nextYear.it2104.line3` | money | Form IT-2104 line 3 (New York State amount) | empty |
| `you.nextYear.it2104.line4` / `spouse.nextYear.it2104.line4` | money | Form IT-2104 line 4 (New York City amount) | empty |
| `you.nextYear.it2104.line5` / `spouse.nextYear.it2104.line5` | money | Form IT-2104 line 5 (Yonkers amount) | empty |
| `you.nextYear.it2104.nyPercent` / `spouse.nextYear.it2104.nyPercent` | number, 0 to 100 | Form IT-2104.1 Part 1: percent of the work in New York State. The entries the page works out write 100 into the box, whatever it held, which the calculation reads the same as empty | empty (all) |
| `you.nextYear.it2104.yonkersPercent` / `spouse.nextYear.it2104.yonkersPercent` | number, 0 to 100 | Form IT-2104.1 Part 3: percent of the work in Yonkers. The entries the page works out write 100 into the box, whatever it held, which the calculation reads the same as empty | empty (all) |
| `you.nextYear.njw4.filingBox` / `spouse.nextYear.njw4.filingBox` | whole number, 1 to 5 | Form NJ-W4 line 2, the box checked | empty |
| `you.nextYear.njw4.rate` / `spouse.nextYear.njw4.rate` | `"A"`, `"B"`, `"C"`, `"D"` or `"E"` | Form NJ-W4 line 3 letter | empty (none) |
| `you.nextYear.njw4.line4` / `spouse.nextYear.njw4.line4` | whole number | Form NJ-W4 line 4 (allowances) | empty |
| `you.nextYear.njw4.line5` / `spouse.nextYear.njw4.line5` | money | Form NJ-W4 line 5 | empty |
| `you.nextYear.otherStateTax` / `spouse.nextYear.otherStateTax` | `"no"` or `"yes"` | Whether the employer takes the other state's tax out of this person's pay (New Jersey tax at a New York job, or New York tax at a New Jersey job for a New York home) | empty |
| `you.nextYear.nyFlat.on` / `spouse.nextYear.nyFlat.on` | `true` or `false` | `true`: the switch "New York State tax is taken out of ... pay by:" is on "A fixed percent of pay" (`docs/spec.md` 22.8 P1; before 2026-12-17 a check box with the same meaning, so older files load the same way). Written only when `true`. Missing or any other value: "New York's tables and Form IT-2104" | empty (the tables) |
| `you.nextYear.nyFlat.percent` / `spouse.nextYear.nyFlat.percent` | number, 0 to 100 | The percent the payroll took out for New York State tax this year (optional since 2026-12-17; since 2026-12-18 the page no longer asks for it and never sends it, but keeps a value from an older file and writes it back) | empty |
| `you.nextYear.nyFlat.percentDecimals` / `spouse.nextYear.nyFlat.percentDecimals` | whole number, 0 to 4 | How many decimals the percent was typed with ("5.50" is 2), so it reads back as typed | empty (from the number) |
| `you.nextYear.nyFlat.priorWithheld` / `spouse.nextYear.nyFlat.priorWithheld` | money | New York State tax taken out of this person's pay this year (optional since 2026-12-17; since 2026-12-18 the page no longer asks for it and never sends it, but keeps a value from an older file and writes it back) | empty |

The page sends these only for people on the household's returns, and the form fields only for the forms that apply to the person's job and home; entries for other forms stay in the file and are restored when they apply again.

### Forms mode: `you.nextYear.formsMode`

Added with the new forms worked out by the page (`docs/spec.md` section 21.8; format 1, added fields only). One value for the household, kept on `you`; `spouse.nextYear.formsMode` is never written or read (a page skips it as an unknown field).

| Field | Type | Meaning | Default |
|---|---|---|---|
| `you.nextYear.formsMode` | `"current"`, `"new"` or `"auto"` | What the form boxes above hold: the person's current forms, copied (`"current"`); new forms the page worked out and the person then edited (`"new"`); or the entries the page works out by itself on every change (`"auto"`, since 2026-12-18). Written as `"new"` always, as `"current"` only when no form box holds an entry, and never as `"auto"`. Changes only the wording of the plan's result, never the numbers | empty (see below) |

Since 2026-12-18 (`docs/spec.md` 20.8.11 OS8): a year whose mode is `"auto"` writes no form box and no `formsMode`, because the page works the entries out again from the other entries on every load. A file without `formsMode` (every file written before, and every year in `"auto"`) loads as `"current"` when some form box holds an entry (forms copied before 2026-12-18) and as `"auto"` otherwise; `"auto"` read from a file loads the same way. So every file written before keeps its meaning and exports to the same bytes. A value other than the three is skipped and listed. It is never sent to the calculation: the plan's numbers depend only on what the boxes hold. The "suggested" marks of earlier versions were never saved or exported.

**Since 2026-12-18 (`docs/spec.md` 20.8.12 AR1, AR2, AR4) the page no longer shows or sends `formsMode` or the form fields** (`w4.*`, `it2104.*` except `it2104.status` at married filing separately, `njw4.*`): the "Advanced" area that held them was removed and the page works out every payroll entry itself. A file with them imports without error, and the page keeps them and writes them back unchanged by the rule above (a year that loads as `"new"` or `"current"` writes every one as read; a year that loads as `"auto"` writes none), so every file written before exports to the same bytes. The import review adds one line for such a year (AR5).

### Plan for next year, the rest of the year: `nextYear.paychecksLeft` and `nextYear.takenOutSoFar`

Added 2026-12-18 with the "Advanced: partway through <Y + 1>" area (`docs/spec.md` 20.8.12 RY12; format 1, added fields only). Each person's own. Written only while typed (`0` is written when typed). A file without them imports exactly as before, and the area starts blank. They describe the plan year <Y + 1>, not the selected year: the old `paystub.checksLeft` and `paystub.withheldToDate.*` keep their own meaning (the rest of the selected year) and stay kept entries.

| Field | Type | Meaning | Default |
|---|---|---|---|
| `you.nextYear.paychecksLeft` / `spouse.nextYear.paychecksLeft` | whole number | Paychecks left in the plan year after the latest pay stub, counting only paychecks after the payroll change starts | empty |
| `you.nextYear.takenOutSoFar.fed`, `you.nextYear.takenOutSoFar.ny`, `you.nextYear.takenOutSoFar.nyc`, `you.nextYear.takenOutSoFar.yonkers`, `you.nextYear.takenOutSoFar.nj`, `spouse.nextYear.takenOutSoFar.fed`, `spouse.nextYear.takenOutSoFar.ny`, `spouse.nextYear.takenOutSoFar.nyc`, `spouse.nextYear.takenOutSoFar.yonkers`, `spouse.nextYear.takenOutSoFar.nj` | money | Income tax taken out so far in the plan year, per tax, from the latest pay stub | empty |

### Plan for next year, amounts besides pay: `nextYear`, `you.nextYear` and `spouse.nextYear`

Added with the donations slider and the pre-tax amount sliders of the plan for next year (`docs/spec.md` 20.8.9; format 1, added fields only); since 2026-12-18 each is a box in view that starts at its default (20.8.11 OS3). Each is the amount expected in the next year, written only when it differs from its default: this year's entry, held to the next year's limit for the dependent care FSA and the HSA (the 401(k) and health FSA default to the entry unchanged).

| Field | Type | Meaning | Default |
|---|---|---|---|
| `nextYear.donations` | money | Donations to charity expected in the next year, for the household | empty (this year's `donations`) |
| `you.nextYear.k401` / `spouse.nextYear.k401` | money | 401(k) contributions expected in the next year | empty (this year's `k401`, held to the next year's limit) |
| `you.nextYear.healthFsa` / `spouse.nextYear.healthFsa` | money | Health FSA expected in the next year | empty (this year's `healthFsa`, held to the next year's limit) |
| `nextYear.dcfsa.amount` | money | Dependent care FSA expected in the next year, on the same person as `dcfsa.from` | empty (this year's `dcfsa.amount`, held to the next year's limit) |
| `you.nextYear.hsa` / `spouse.nextYear.hsa` | money | HSA from paycheck expected in the next year | empty (this year's `hsa`, held to the next year's limit) |

A file without them, and saved data from before them, load as empty: the plan uses this year's amounts (held to the limits). An amount above the next year's limit is kept as written, and the plan uses the limit.

### Plan for next year, scholarship gift: `you.nextYear.scholarshipGift` and `spouse.nextYear.scholarshipGift`

Added with the federal scholarship credit (`docs/spec.md` 24.7, 2026-12-28; format 1, added fields only).

| Field | Type | Meaning | Default |
|---|---|---|---|
| `you.nextYear.scholarshipGift` / `spouse.nextYear.scholarshipGift` | money | Cash that person expects to give in the next year to an approved scholarship organization for the federal credit; not part of `nextYear.donations`. Kept as written; at most the year's maximum ($1,700 for 2027) counts | empty (none) |

A file without them, and saved data from before them, load as empty: no credit.

### Plan for next year, health plans per paycheck: `you.nextYear.healthPerPaycheck` and `spouse.nextYear.healthPerPaycheck`

Added with the one-screen plan (`docs/spec.md` 20.8.11 OS3b, 2026-12-18; format 1, added fields only).

| Field | Type | Meaning | Default |
|---|---|---|---|
| `you.nextYear.healthPerPaycheck` / `spouse.nextYear.healthPerPaycheck` | money (dollars and cents) | The person's pre-tax health plans (medical, dental and vision) taken out of each paycheck in the next year, as typed. Written only while typed and different from the figure the page shows from this year's `healthPremiums` and the next year's paychecks. The next-year call gets it times `nextYear.paychecks` as `healthPremiums`; with no paychecks entered, this year's amount | empty (this year's `healthPremiums`, spread over the paychecks) |

A file without them, and saved data from before them, load as empty, and the plan uses this year's health premiums unchanged.

### Plan for next year, investment income: `nextYear`

Added 2026-12-28 (`docs/spec.md` section 28; format 1, added fields only). For the household, each written only when it differs from this year's entry.

| Field | Type | Meaning | Default |
|---|---|---|---|
| `nextYear.interest` | money | Interest expected in the next year | empty (this year's `interest`) |
| `nextYear.ordDividends` | money | Dividends expected in the next year | empty (this year's `ordDividends`) |
| `nextYear.qualDividends` | money | The qualified part of them. Kept as written; the plan uses at most the dividends | empty (this year's `qualDividends`, at most the next year's dividends) |
| `nextYear.stGains` | money | Short-term profits from sales expected in the next year | empty (this year's `stGains`) |
| `nextYear.ltGains` | money | Long-term profits from sales expected in the next year | empty (this year's `ltGains`) |

A file without them, and saved data from before them, load as empty: the plan uses this year's amounts, as before.

### Plan for next year, children and childcare: `nextYear`

Added 2026-12-28 (`docs/spec.md` section 29; format 1, added fields only).

| Field | Type | Meaning | Default |
|---|---|---|---|
| `nextYear.childcare` | money | Childcare paid for in the next year, written only when it differs from this year's | empty (this year's `childcare`) |
| `nextYear.family.turning4` / `nextYear.family.turning6` / `nextYear.family.turning13` / `nextYear.family.turning17` | whole number | How many of this year's children turn that age in the next year | empty (none) |
| `nextYear.family.noLongerDependents` | whole number | How many of the dependents 17 or older are no longer dependents in the next year | empty (none) |
| `nextYear.family.newBabies` | whole number | Babies expected in the next year | empty (none) |

A file without them, and saved data from before them, load as empty: the plan uses this year's family and childcare, as before.

### Extra Social Security: `you.socialSecurityWithheld` and `spouse.socialSecurityWithheld`

Added with the "Less common situations" section (format 1, added fields only). Each person's own in every filing status (unlike `withheld`, which is the household total). A file without them imports exactly as before. A page from before them skips them as unknown fields and lists them.

| Field | Type | Meaning | Default |
|---|---|---|---|
| `you.socialSecurityWithheld` / `spouse.socialSecurityWithheld` | money | Social Security taken out of that person's pay for the whole year, all employers added together (box 4 of every W-2 summed), counting at most the year's maximum from any one employer. `0` is written when typed. With `"single"` or `"hoh"` only `you` is used; `spouse` is kept in the file | empty (not entered) |

The page sends the value only while the box is shown (the person's `work` is not `"none"`) and filled in. Rules: `docs/spec.md` section 17.

### Notes marked as checked: `confirmed`

A list of the "Check this" notes the person marked "I checked this, it is right" for that year. Each item:

| Field | Type | Meaning |
|---|---|---|
| `kind` | string | The kind of note |
| `field` | string or `null` | The file field the note is about (for example `"you.healthFsa"`), or `null` |
| `text` | string | The note's words |

A note is shown as checked only while the page shows a note with the same kind, field and words. Default: an empty list (left out).

## How the calculation's names map

The names follow the input the page sends to the calculation (`spouses[0]` is `you`, `spouses[1]` is `spouse`), with these differences where the page asks in a different shape:

- `dependents` holds counts per age group; the calculation gets one entry per dependent at a representative age of that group. At a New York home, `age4to5` of the `under6` children are sent at age 4 and the rest at age 3.
- `home` becomes the calculation's `home` (left out for `"NJ"`). `workInYonkers` is sent as `true` only when it is used.
- `withheld` is the household total; the calculation gets it on the first person. With `"separate"` it is your own, and `spouse.withheld` goes on the second person.
- `nextYear.pay` becomes the next-year call's `salary` (`docs/spec.md` 20.3 rule I6); the other `nextYear` fields go to `spouses[i].nextYear` under the same names (except `formsMode`, which is never sent, and `k401`, `healthFsa` and `hsa`, which replace the person's own amounts in the next-year call, 20.3 rule I9), with `priorSalary` and `priorWithheld` added from this year's `salary` and `withheld` (20.3 rule I8). `nyFlat` goes to `spouses[i].nextYear.nyFlat` only while `on` is `true` and the person works in New York, with `priorPreTax` added from this year's amounts taken out before tax (`docs/spec.md` 22.2); old files have no `nyFlat` and import with the option off.
- `nextYear.donations` and `nextYear.dcfsa.amount` replace the next-year call's `donations` and `dcfsa.amount` (`docs/spec.md` 20.3 rule I9).
- `dcfsa.from` is `"you"` or `"spouse"`; the calculation gets the person's position (0 or 1).
- `filing` becomes the calculation's `filingStatus` (left out for `"joint"`). With `"single"` or `"hoh"` the calculation gets an empty second person.
- `allocation.*Share*` are the calculation's own names; the page shows and saves them as percentages.
- `you.paystub` and `spouse.paystub` go on the person (`spouses[i].paystub`), with only the entries that are filled in; `withholdingPlan` is the calculation's own name.
- `you.socialSecurityWithheld` and `spouse.socialSecurityWithheld` go on the person (`spouses[i].socialSecurityWithheld`), the calculation's own name.
- `allocation.childcareSpouse` and `claimedBy.*` are `"you"` or `"spouse"`; the calculation gets 0 or 1 (`"auto"`: left out, or the split the page found cheapest, on each dependent's `claimedBy`).

## Import

- The file is read with `JSON.parse` only, must be at most 1 MB, and every value is cleaned the same way as typed input (commas and `$` allowed in money text, amounts rounded to cents and capped).
- A value that cannot be read (for example `"lots"` as a salary, or `"Mars"` as a work state) is skipped and listed.
- A field the page does not know is skipped and listed: "2 unknown fields were skipped: ...".
- For each year in the file the person sees: "new" (nothing saved for that year), "identical, nothing to do", or a table of only the differing fields ("Saved now", "In the file") with the choice "Use the file" (default) or "Keep what is saved". A field filled in now but missing from the file counts as a difference, because using the file would clear it.
- Years not in the file are never touched.

## Example

```json
{
  "app": "tax-calculator",
  "format": 1,
  "exported": "2026-12-10",
  "years": {
    "2026": {
      "filing": "joint",
      "home": "NJ",
      "you": { "work": "NJ", "salary": 150000, "healthFsa": 4000 },
      "spouse": { "work": "none" },
      "dependents": { "age17to18": 1 },
      "donations": 6000,
      "withheld": { "fed": 20000, "nj": 4000 }
    }
  }
}
```
