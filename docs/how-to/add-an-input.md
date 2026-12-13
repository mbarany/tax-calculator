# Add an input

Worked example: the payroll health FSA (`spouses[i].healthFsa`), added to `docs/spec.md` and then corrected to a warning-only limit (`docs/decisions.md`, 2026-12-09 entries). Follow the same order for any new input.

## 1. Rules text first

- [ ] Find the rules in official sources and quote them in research (`docs/research/`). Health FSA: the per-employee limit from `RP24-40` sec 3.16 (2025) and `RP25-32` sec 4.15 (2026); New Jersey keeps it in wages per `TB-39(R)` example 2; federal and payroll treatment as for health premiums.
- [ ] Write the rule into `docs/spec.md`: input name and type, missing and negative handling, limits and what happens above them, every place it changes a number, new outputs, new warnings (exact text), interaction with other inputs. Health FSA wrote down:
  - Input `spouses[i].healthFsa`, missing = 0, negative becomes 0 with the usual warning.
  - Federal box 1 and Social Security / Medicare wages are reduced; New York source wages follow box 1; New Jersey wages are not reduced; state payroll bases unchanged.
  - Salary clamp order: HSA, health premiums, health FSA, dependent care FSA, 401(k).
  - Limit `PARAMS[year].healthFsaLimit`: above it, warning only (it replaced a clamp, `docs/decisions.md` 2026-12-09, because the limit is per plan year and a non-calendar plan year can legally exceed it in one calendar year).
  - New outputs `health_fsa_a`, `health_fsa_b`, `health_fsa_total`; `take_home` subtracts them.
  - One household warning when a health FSA and an HSA are both entered.
  - Swapping the spouses leaves household values identical.
- [ ] Say how the input behaves for every filing status and every home (`docs/spec.md` section 2 "How each status reads the existing keys"; a home difference is a flag in `HOME_LAYOUT`, never a home test elsewhere). An input that is missing or at its default must leave every existing result unchanged (filing status invariant 1, home invariant 1 in `docs/spec.md` section 13). `workInYonkers` and `withheld.nyc` / `withheld.yonkers` are recent examples.
- [ ] An input for the withholding helper (pay stub entries) follows `docs/spec.md` section 16 instead: key in 16.3, checks in 16.4, its warnings in `withholdingPlan.warnings` (16.9.4), never in `warnings`. The existing validation of section 3 must not read it, so every result without it stays byte-identical (16.11 invariant 1).
- [ ] Add a dated `docs/decisions.md` entry with the reason.

## 2. Engine and reference, by independent workers

- [ ] Engine worker (reads `docs/spec.md` and research only): `src/engine.js`. For health FSA: `PARAMS[year].healthFsaLimit` with citation, cleaning and the warning in `prepare()`, the salary clamp, wage formulas in `computeCore()`, the new output keys.
- [ ] Reference worker (reads `docs/spec.md` and research only, never `src/engine.js`): `tests/reference/ref.py`, same rules.
- [ ] Neither worker reads the other's file. Disagreements are settled in `docs/spec.md`, then both are fixed.

## 3. Vectors

- [ ] `tests/vectors.test.js` and `tests/reference/test_ref.py`: hand-computed cases from the spec and research: below, at and above each limit, the clamp order, each wage definition, the new warning texts.

## 4. Generator sets

- [ ] `tests/diff/gen.js`: new named sets for the input (health FSA added `hfsa-boundary`, `hfsa-grid`, `hfsa-fuzz`, `hfsa-njlow-fuzz`), using a new seed so existing sets keep identical inputs.
- [ ] Add the new output keys to `ORDER` in `tests/diff/run.js` in computation order.
- [ ] `node tests/diff/run.js`: every household from before the change must still agree, and the new sets must agree fully.

## 5. Page

- [ ] Field in `src/page.html` (health FSA: `s0-healthfsa`, `s1-healthfsa`), in the right tab and section, plain label and help text.
- [ ] Add the id to the field lists (`MONEY_IDS`, `CHECK_IDS` or `SELECT_OPTIONS` / `SELECT_DEFAULTS`) so it is saved, restored and counted by "nothing entered". Missing saved values load as blank or default, so old saved data needs no storage version bump; bump `STORAGE_VERSION` and add an upgrade step only when old data must be rewritten.
- [ ] Map it in `gatherInput()`. If it applies only at some homes (like the Yonkers checkbox or the city withholding boxes), show it only there and send nothing elsewhere, so New Jersey home input stays the same as before.
- [ ] Page checks in `pageChecks()` if needed (health FSA counts in "deductions above salary").
- [ ] Each new engine warning: a `WARNING_REWRITES` entry (plain words) and a `WARNING_KINDS` entry (field link). Health FSA: `HEALTH_FSA_LIMIT_WARNING` points at the spouse's field; `HEALTH_FSA_AND_HSA_WARNING` names no one, so `allChecks()` points it at the first health FSA entered.
- [ ] Show the new outputs where they belong in the results.
- [ ] Export: add the field to the export file under its engine input name (`docs/export-format.md`). Adding a field is allowed; renaming or removing one is not.
- [ ] `tests/ui.test.js` and `tests/e2e.test.js`: the field maps to the right engine key, is saved and restored, its warnings show in plain words on the right field, and e2e scenarios cover it.

## 6. Rerun all suites

- [ ] `npm test` (fast and slow). Zero failures.
- [ ] `tests/oracles/run_all.sh` if any outside tool models the input (PolicyEngine-US modeled the payroll HSA; check the same for a new input).
- [ ] Update `docs/verification.md` and `docs/architecture.md` (input table).
