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


def main():
    data = json.load(sys.stdin)
    out = []
    for inp in data:
        try:
            out.append(ref.compute(inp))
        except Exception as e:  # report, do not stop the batch
            out.append({"error": "%s: %s" % (type(e).__name__, e),
                        "trace": traceback.format_exc(limit=3)})
    # The reference may return extra fields (e.g. a detail dict holding Decimals); serialize them as strings.
    json.dump(out, sys.stdout, default=str)


if __name__ == "__main__":
    main()
