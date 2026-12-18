#!/usr/bin/env python3
"""Run the Python reference per scenario, isolating exceptions.

stdin: JSON array of contract inputs. stdout: JSON array of {values, warnings} or {error}.
The reference module is imported read-only from tests/reference/ref.py (not modified).
"""
import json
import os
import sys
import traceback

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "reference"))
import ref  # noqa: E402


# Section 19 functions, called directly for inputs {"__paycheck__": name, "args": [...]} (tests/diff/paycheck.js).
# The *Higher names are the 20.5.1 "higherSingle" readings: single lines with the married Table B.
PAYCHECK = {
    "fed": lambda a: ref.fed_paycheck(*a),
    "nys": lambda a: ref.nys_paycheck(*a),
    "nysHigher": lambda a: ref.nys_paycheck(a[0], a[1], a[2], "single", a[3], a[4], a[5], table_b="married"),
    "nyc": lambda a: ref.nyc_paycheck(*a),
    "nycHigher": lambda a: ref.nyc_paycheck(a[0], a[1], a[2], "single", a[3], a[4], table_b="married"),
    "yonkersResident": lambda a: ref.yonkers_resident_paycheck(*a),
    "yonkersResidentHigher": lambda a: ref.yonkers_resident_paycheck(a[0], a[1], a[2], "single", a[3], a[4], table_b="married"),
    "yonkersNonresident": lambda a: ref.yonkers_nonresident_paycheck(*a),
    "nj": lambda a: ref.nj_paycheck(*a),
    "njAtNy": lambda a: ref.nj_at_new_york_employer(*a),
    "wageBase": lambda a: ref.paycheck_wage_base(*a),
    "share": lambda a: ref.per_paycheck(*a),
}


def read_params(path):
    """A value of ref.PARAMS by path [year, key, ...] (data keys compared with the engine's PARAMS by run.js)."""
    x = ref.PARAMS
    for k in path:
        if not isinstance(x, dict) or k not in x:
            return {"missing": True}
        x = x[k]
    return {"value": x}


def read_common(key):
    """A value of ref.COMMON (the reference's figures shared by every year), as read_params shapes it."""
    return {"value": ref.COMMON[key]} if key in ref.COMMON else {"missing": True}


def run_one(inp):
    if isinstance(inp, dict) and "__common__" in inp:
        return read_common(inp["__common__"])
    if isinstance(inp, dict) and "__paycheck__" in inp:
        return {"value": PAYCHECK[inp["__paycheck__"]](inp["args"])}
    if isinstance(inp, dict) and "__params__" in inp:
        return read_params(inp["__params__"])
    return ref.compute(inp)


def main():
    data = json.load(sys.stdin)
    out = []
    for inp in data:
        try:
            out.append(run_one(inp))
        except Exception as e:  # report, do not stop the batch
            out.append({"error": "%s: %s" % (type(e).__name__, e),
                        "trace": traceback.format_exc(limit=3)})
    # REF_RUNNER_SLIM=1 (comparison shards): drop detail and trace, which run.js deletes unread anyway.
    if os.environ.get("REF_RUNNER_SLIM") == "1":
        for x in out:
            if isinstance(x, dict):
                x.pop("detail", None)
                x.pop("trace", None)
    # The reference may return extra fields (e.g. a detail dict holding Decimals); serialize them as strings.
    json.dump(out, sys.stdout, default=str)


if __name__ == "__main__":
    main()
