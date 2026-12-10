#!/bin/bash
# Full rerun for tax years 2025 and 2026: scenarios -> engine -> official tables -> oracles (years in parallel,
# about 20 min) -> results.md
set -euo pipefail
cd "$(dirname "$0")"
# Python with policyengine-us, taxcalc, tenforty (see README): $PY, else ./.venv, else python3 on PATH.
if [ -z "${PY:-}" ]; then if [ -x .venv/bin/python ]; then PY=.venv/bin/python; else PY=python3; fi; fi
YEARS="2025 2026"
mkdir -p out
[ -f data/official_tables.json ] || "$PY" extract_tables.py
"$PY" scenarios.py
for y in $YEARS; do node run_engine.js "$y"; done
node check_tables.js
for y in $YEARS; do "$PY" run_oracles.py "$y" > "out/run_$y.log" 2>&1 & done
wait
for y in $YEARS; do tail -1 "out/run_$y.log"; done
"$PY" compare.py
