#!/bin/bash
# Full rerun for tax years 2025 and 2026, all four filing statuses: scenarios -> engine -> official tables -> oracles
# (joint per year plus 8 parallel chunks per year for single / head of household / separate, about 25 min) -> results.md
set -euo pipefail
cd "$(dirname "$0")"
# Python with policyengine-us, taxcalc, tenforty (see README): $PY, else ./.venv, else python3 on PATH.
if [ -z "${PY:-}" ]; then if [ -x .venv/bin/python ]; then PY=.venv/bin/python; else PY=python3; fi; fi
YEARS="2025 2026"
CHUNKS="${CHUNKS:-8}"
mkdir -p out
[ -f data/official_tables.json ] || "$PY" extract_tables.py
"$PY" scenarios.py
for y in $YEARS; do node run_engine.js "$y"; done
node check_tables.js
rm -f out/oracles_20*_single*.json out/oracles_20*_hoh*.json out/oracles_20*_separate*.json
for y in $YEARS; do
  "$PY" run_oracles.py "$y" --status joint > "out/run_$y.log" 2>&1 &
  for i in $(seq 1 "$CHUNKS"); do
    "$PY" run_oracles.py "$y" --status single,hoh,separate --chunk "$i/$CHUNKS" > "out/run_${y}_status_$i.log" 2>&1 &
  done
done
wait
for y in $YEARS; do tail -1 "out/run_$y.log"; tail -q -n 3 "out/run_${y}_status_"*.log | grep scenarios; done
"$PY" compare.py
