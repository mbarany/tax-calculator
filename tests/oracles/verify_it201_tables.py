"""Independent check of tests/oracle-data/ny-it201-tables-2025.json against the official 2025 IT-201 instructions page.
usage: python3 verify_it201_tables.py <it201i-2025.htm from https://www.tax.ny.gov/forms/html-instructions/2025/it/it201i-2025.htm> [json]
Prints, for the New York State and New York City tables, the official row count, a sample of about 270 rows compared, and the
mismatches over every row. Run of 2026-12-10: 1,302 rows each, sample 268 rows each, 0 mismatches (sample and full)."""
import re, sys, json, html
src = sys.argv[1]
js = sys.argv[2] if len(sys.argv) > 2 else __import__("os").path.join(__import__("os").path.dirname(__import__("os").path.abspath(__file__)), "..", "oracle-data", "ny-it201-tables-2025.json")
t = open(src, encoding="utf-8", errors="replace").read()
# tables in document order, each tagged by its caption
tabs = re.findall(r'<table[^>]*>\s*<caption[^>]*>([^<]*)</caption>(.*?)</table>', t, re.S)
rows = {"nys": [], "nyc": []}
for cap, body in tabs:
    key = "nyc" if "City" in cap else "nys" if "State" in cap else None
    if not key: continue
    for tr in re.findall(r'<tr[^>]*>(.*?)</tr>', body, re.S):
        cells = [html.unescape(re.sub(r'<[^>]+>', '', c)).strip().replace(",", "").replace("$", "") for c in re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>', tr, re.S)]
        if len(cells) == 5 and all(re.fullmatch(r'\d+', c) for c in cells):
            rows[key].append([int(c) for c in cells])
J = json.load(open(js))
out = {}
for k in ("nys", "nyc"):
    off, mine = rows[k], J[k]
    n = len(off)
    sample_idx = sorted(set(list(range(0, n, max(1, n // 150))) + list(range(n - 60, n)) + list(range(0, 60))))
    smis = [i for i in sample_idx if i >= len(mine) or off[i] != mine[i]]
    full = sum(1 for a, b in zip(off, mine) if a != b) + abs(len(off) - len(mine))
    out[k] = dict(official_rows=n, json_rows=len(mine), sample_rows=len(sample_idx), sample_mismatches=len(smis),
                  full_mismatches=full, first=off[0], last=off[-1],
                  sample_examples=[off[i] for i in sample_idx[::40]])
print(json.dumps(out, indent=1))
