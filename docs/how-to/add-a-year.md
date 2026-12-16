# Add or remove a tax year

A year is data: one `PARAMS` entry in each implementation, plus tests and docs. If a new year needs `if (year === ...)` anywhere, the design is wrong: add a `PARAMS` value or flag instead.

Tax year 2024 was once added this way (research file, `docs/spec.md` and `docs/decisions.md` entries, `PARAMS[2024]`, extracted tables, source audit) and later removed with the "remove a year" list below. Both directions touch the same places.

## Add a year

Do the steps in order. Each step's output is the input of the next.

### 1. Research (evidence first)

- [ ] Write a research file `docs/research/NN-tax-year-YYYY.md` with:
  - Source list with ids (`docs/sources.md` style), URL and fetch date for every document.
  - Every key of the newest existing `PARAMS[year]`, one row each: the new value, the quote, the source id. Mark values that are unchanged and say which document states that.
  - Rules that differ from the newest year (not just values): what changes, quote, source.
  - Worked test cases computed by hand from the official forms.
  - Official tables parsed in full (Tax Table, EIC Table, NJ Tax Table, IT-216 tables, the New York State and New York City tax tables of IT-201-I, the New York City and Yonkers credit tables) as JSON in `tests/oracle-data/`: `eic-YYYY.json`, `nj-table-YYYY.json`, `it216-YYYY.json`, `ny-it201-tables-YYYY.json`, `nyc-yonkers-credit-tables-YYYY.json`. Use the same method as `tests/oracles/extract_tables.py` (and `tests/oracles/verify_it201_tables.py` for the IT-201 tables).
  - Open questions.
- [ ] Add every new document to `docs/sources.md` and the file to `docs/research/INDEX.md`.
- [ ] If a document is not published yet (New York often publishes late), say so with the URL tried, and decide in `docs/decisions.md` how the year is handled until it appears (see how 2026 uses `ny.provisional`, `nyc.provisional` and `yonkers.provisional`, which drive the provisional warnings in `docs/spec.md` section 14, and `withholding.safeHarbourProvisional`, which drives `penalty_free.provisional` in section 16.8). When the forms appear, set the flag to false.

### 2. Rules

- [ ] Update `docs/spec.md`: the year list, section 14 (Year parameters), section 16.10 (withholding helper parameters: pay periods, the penalty percentages and floors from Form 2210, IT-2105.9 and NJ-2210, and the last estimated payment due dates from 1040-ES, IT-2105 and NJ-1040-ES), section 19.11 (the employer paycheck tables: Pub 15-T line 1g and Worksheet 1A, NYS-50-T-NYS Tables B and C, Method 2 lines and Method 3 start, NYS-50-T-NYC, NYS-50-T-Y, NJ-WT; say which are unchanged and which are not yet published), section 20.7 (`samePayTakesOutLess`: does the new year's table take out less at the same pay than the year before, or `null` with no research), section 21.3.2 (`paycheck.fed.w4Step3`: Form W-4 Step 3's amount per child under its age limit, per other dependent, and its income limits, from the year's Form W-4; a draft form makes it a provisional item), and any rule that differs. Each rule that exists in one year only must be stated as a parameter or flag, not a year test.
- [ ] Add a dated entry to `docs/decisions.md`.

### 3. Two independent implementations

Use two workers. Each reads only `docs/spec.md` and the research, never the other implementation.

- [ ] Engine: add `PARAMS[YYYY]` in `src/engine.js` (every group: `fed`, `payroll`, `ny`, `nj`, `nyc`, `yonkers`, `limits`, `hsa`, `healthFsaLimit`, `withholding`, `paycheck`; `paycheck` through `paycheckGroup`, with tables identical to the year before shared, as `PER_PERIOD_TABLES_IDENTICAL_2026_2027` does, then `paycheck.fed.w4Step3`), every value with a comment citing the research file and source id. Point at an earlier year's table only when the research says it is identical (as `PARAMS[2026].nj.schedule = PARAMS[2025].nj.schedule` does). Update the year message in `prepare()`.
- [ ] Reference: add the year to `PARAMS` in `tests/reference/ref.py` (and any table JSON it loads, such as `tests/reference/nj_table_YYYY.json`), cited the same way.
- [ ] New rule differences become `PARAMS` fields read by the shared code path in both.

### 4. Tests

- [ ] `tests/vectors.test.js` and `tests/reference/test_ref.py`: the research worked cases, plus the exhaustive table loops over the new `tests/oracle-data/*-YYYY.json` files.
- [ ] Paycheck tables: the research's worked employer examples (Pub 15-T, NYS-50-T, NJ-WT) as vectors in both builds, and the comparison's section 19 function calls for the year.
- [ ] `tests/diff/gen.js`: add the year to every year list (the default `years` lists, `HSA_YEARS`, `HFSA_YEARS`, the NJ low-income loop). Boundaries come from `PARAMS`, so new thresholds are covered automatically.
- [ ] `tests/oracles/`: add the year to `run_all.sh` (`YEARS`), `scenarios.py`, `check_tables.js`, `compare.py` (`YEARS`), and the table URLs in `extract_tables.py` and `README.md`. Note which outside tools support the year (OpenTaxSolver through tenforty lags a year).
- [ ] `tests/ui.test.js` and `tests/e2e.test.js`: add the year to their year loops.
- [ ] Source audit: a new `tests/audit/` file that checks every `PARAMS[YYYY]` value against a freshly fetched official document, without trusting the research quotes (see `tests/audit/parameter-audit-recheck.md` for the format).

### 5. Page

- [ ] Add the year to `SUPPORTED_YEARS` in `src/page.html`. The year menu, default year (newest) and per-year saved state follow from it.
- [ ] Check any page text that names a year or a limit reads it from `TaxEngine.PARAMS`, not a copy.
- [ ] `node build.js`.

### 6. Run everything and update docs

- [ ] `npm test` (fast and slow), then `tests/oracles/run_all.sh`. Zero failures; zero differential mismatches; any new dispute documented with its arithmetic.
- [ ] Update `docs/verification.md` (results and confidence for the new year), `docs/architecture.md` (year list), `CLAUDE.md` and `README.md` (covered years), `docs/export-format.md` if it lists years.

## What adding 2027 taught

Tax year 2027 was added for the plan for next year only (`docs/spec.md` sections 18 to 20, decisions Next year 2, 15, 22 to 24, Paycheck 1 to 7). The plan for a year Y + 1 needs `PARAMS[Y + 1].paycheck`; without it the exact route reports `NO_TABLES` and only the simple route works. Three things to do the same way next time:

- **The year check comes from the `PARAMS` keys.** Both builds accept exactly the years that have a `PARAMS` entry, and the error message is built from the same keys (`SUPPORTED_YEARS_TEXT` in `src/engine.js`, the same list in `tests/reference/ref.py`): "year must be 2025, 2026 or 2027". Adding a year adds it to the message; no hand-written year list to update.
- **Warning strings name the year computed.** The "forms not yet published" warnings for New York State, New York City and Yonkers carried "2026" written in; a 2027 calculation would have printed the wrong year. They now take the tax year (decision Next year 24). Grep both builds and the page's `WARNING_REWRITES` for a four-digit year in a string before adding a year.
- **Unpublished values are carried over and listed.** A value the research finds unpublished and not derivable is carried over from the previous year and marked "carried over" in the spec's year table, and every such value is named in `PARAMS[YYYY].provisionalItems`, which the page shows verbatim under "Not yet published for <year>" (`docs/spec.md` 18.10.10, 18.11 P4). For 2027 that was 24 figures in 22 items, plus the draft or unpublished forms. When a form is published, replace the value, remove its item, and the mark goes away on its own when the list is empty.
- **Keep the earlier years byte-identical.** Before adding the year, record the earlier years' comparison inputs and engine outputs (`tests/diff/baseline.js`, `tests/diff/baseline-2025-2026.json`); every later run checks each earlier set against them.
- **A year can exist without being selectable.** 2027 is in `PARAMS` but not in `SUPPORTED_YEARS`; only the plan for next year calls it. Making it selectable is step 5 above and a roadmap item.

## Remove a year

- [ ] `docs/spec.md` and a dated `docs/decisions.md` entry first.
- [ ] `PARAMS[YYYY]` in `src/engine.js` and the year message in `prepare()`; anything another year aliases from it must be moved to the year that keeps it.
- [ ] `PARAMS` in `tests/reference/ref.py` and its table JSON in `tests/reference/`.
- [ ] `SUPPORTED_YEARS` in `src/page.html`. Saved data for the year stays in storage untouched and is never shown (`otherSavedYears`); keep a ui test for that.
- [ ] Vectors and reference tests for the year (`tests/vectors.test.js`, `tests/reference/test_ref.py`).
- [ ] Generator year lists in `tests/diff/gen.js`, then regenerate `tests/diff/report.md`.
- [ ] `tests/oracle-data/*-YYYY.json`.
- [ ] `tests/oracles/` year lists (`run_all.sh`, `scenarios.py`, `check_tables.js`, `compare.py`) and README.
- [ ] Year loops in `tests/ui.test.js` and `tests/e2e.test.js`.
- [ ] Docs: `docs/research/` and its index, `docs/sources.md` (documents cited only for that year), `docs/verification.md`, `docs/architecture.md`, `CLAUDE.md`, `README.md`.
- [ ] Export: old export files that contain the year must still import (the year is skipped and listed, never an error). See `docs/export-format.md`.
- [ ] `npm test`: zero failures, no test deleted to get there except tests that only covered the removed year.
