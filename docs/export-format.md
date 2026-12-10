# Export file format

The calculator's menu has **Export** and **Import**. Export writes a JSON file with what was entered for one tax year or for every year that has entries. Import reads such a file back, shows what would change, and changes nothing until the person confirms.

## Rules that never change

1. `format` is a whole number. It only ever goes up by one.
2. There is never a breaking change. Fields are only added. A field is never renamed, removed or given a new meaning.
3. A missing field always means its default (listed below). Empty fields and defaults are left out of the file.
4. Field names are the calculation's own input names, grouped as `you`, `spouse` and household. They are never the page's element ids, so a redesign of the page never breaks an old file.
5. When a format change is ever needed, the page gets an upgrade step `upgrade[n]: format n -> n+1` (`FILE_UPGRADES` in `src/page.html`). Import runs every step from the file's format up to the current one. Format 1 has no steps.
6. A file whose `format` is higher than the page knows is refused: "This file was made by a newer version of the calculator. Open the newest version of the calculator to import it."
7. Every file in `tests/export-fixtures/` named `format-N-*.json` is permanent. Tests import each one and compare with the expectations recorded in `format-N-expected.json` or in a later `format-N-expected-<topic>.json` beside it (the filing status fixtures use `format-1-expected-filing-statuses.json`). Fixtures and expectation files are only ever added, never edited or deleted.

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
| `home` | string | State of the home. Only `"NJ"` today. Any other value: that year is refused. | `"NJ"` |

Both are always written, so a later version can add other values without changing the format. The values `"separate"`, `"single"` and `"hoh"` were added this way, still format 1: a file from before them only ever holds `"joint"` and imports exactly as before.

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
| `propertyTax` | money | Property tax on the New Jersey home | empty (0) |
| `mortgageInterest` | money | Mortgage interest | empty (0) |

### Taxes already paid: `withheld`

Yearly totals for the household from the last pay stubs. Empty means not entered, which is different from `0`: with nothing entered the page shows no refund or amount owed for that tax.

| Field | Type | Meaning | Default |
|---|---|---|---|
| `withheld.fed` | money | Federal income tax taken out of pay | empty (not entered) |
| `withheld.ny` | money | New York income tax taken out of pay. Not used while neither person works in New York. | empty (not entered) |
| `withheld.nj` | money | New Jersey income tax taken out of pay | empty (not entered) |

### Filing separately only: `allocation`, `claimedBy` and `spouse.withheld`

Added with the filing statuses (format 1, added fields only). They are saved and written whatever the filing status, and used only while `filing` is `"separate"`.

| Field | Type | Meaning | Default |
|---|---|---|---|
| `allocation.investmentShareA` | number, 0 to 1 | Your share of interest, dividends and profits from sales (`0.5` is half). A value above 1 is kept as typed; the calculation caps it at 1 and says so. | empty (half each) |
| `allocation.propertyTaxShareA` | number, 0 to 1 | Your share of the property tax for the federal and New York deductions | empty (half each) |
| `allocation.mortgageShareA` | number, 0 to 1 | Your share of the mortgage interest | empty (half each) |
| `allocation.donationShareA` | number, 0 to 1 | Your share of the donations | empty (half each) |
| `allocation.childcareSpouse` | `"auto"`, `"you"` or `"spouse"` | Which return the childcare costs go on; `"auto"` is whoever claims more children under 13 | `"auto"` |
| `claimedBy.under6`, `claimedBy.age6to12`, `claimedBy.age13to16`, `claimedBy.age17to18`, `claimedBy.college17to21`, `claimedBy.college22to23`, `claimedBy.other` | `"auto"`, `"you"` or `"spouse"` | Who claims the dependents of that age group (the same names as `dependents`); `"auto"` lets the page try every split and keep the one with the lowest total tax | `"auto"` |
| `spouse.withheld.fed` | money | Federal income tax taken out of your spouse's pay. With `"separate"`, `withheld` is your own pay only. | empty (not entered) |
| `spouse.withheld.ny` | money | New York income tax taken out of your spouse's pay. Not used while your spouse does not work in New York. | empty (not entered) |
| `spouse.withheld.nj` | money | New Jersey income tax taken out of your spouse's pay | empty (not entered) |

### Notes marked as checked: `confirmed`

A list of the "Check this" notes the person marked "I checked this, it is right" for that year. Each item:

| Field | Type | Meaning |
|---|---|---|
| `kind` | string | The kind of note |
| `field` | string or `null` | The file field the note is about (for example `"you.healthFsa"`), or `null` |
| `text` | string | The note's words |

A note is shown as checked only while the page shows a note with the same kind, field and words. Default: an empty list (left out).

## How the calculation's names map

The names follow the input the page sends to the calculation (`spouses[0]` is `you`, `spouses[1]` is `spouse`), with three differences where the page asks in a different shape:

- `dependents` holds counts per age group; the calculation gets one entry per dependent at a representative age of that group.
- `withheld` is the household total; the calculation gets it on the first person. With `"separate"` it is your own, and `spouse.withheld` goes on the second person.
- `dcfsa.from` is `"you"` or `"spouse"`; the calculation gets the person's position (0 or 1).
- `filing` becomes the calculation's `filingStatus` (left out for `"joint"`). With `"single"` or `"hoh"` the calculation gets an empty second person.
- `allocation.*Share*` are the calculation's own names; the page shows and saves them as percentages.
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
