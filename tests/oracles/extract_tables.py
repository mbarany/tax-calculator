"""Parse the official tax tables into data/official_tables.json (rows are [at_least, less_than, mfj_tax]).
Sources (text extracts of the official documents, made with pypdf; see README):
  IRS 2025: i1040gi.pdf (2025 Form 1040 instructions, "2025 Tax Table")
  IRS 2026: i1040tt.pdf (Publication 1040 (2026) Tax and EIC Tables, "2026 Tax Table")
  NJ 2025:  NJ-1040 2025 instructions (other_forms/tgi-ee/2025/1040i.pdf), "2025 NEW JERSEY TAX TABLE"
  NJ 2026:  NJ-1040 2026 instructions (pdf/current/1040i.pdf), "2026 NEW JERSEY TAX TABLE"
  NY 2025:  https://www.tax.ny.gov/pit/file/tax-tables/it203i-2025.htm (saved HTML)
usage: extract_tables.py [DOCS_DIR]   (default: $ORACLE_DOCS, else tests/oracles/extracts/)
A table whose extract is missing from DOCS_DIR keeps its rows from the existing data/official_tables.json."""
import html, json, os, re, sys
DOCS = sys.argv[1] if len(sys.argv) > 1 else os.environ.get(
    "ORACLE_DOCS", os.path.join(os.path.dirname(os.path.abspath(__file__)), "extracts"))
num = lambda s: int(s.replace(",", "").replace("$", ""))
TOK = re.compile(r"^(\d{1,3}(,\d{3})*|\d+)$")

def irs(path, marker):
    t = open(path).read(); t = t[t.index(marker):]
    out = []
    for line in t.splitlines():
        p = line.split()
        if len(p) == 6 and all(TOK.match(x) for x in p):
            lo, hi, s, mfj, mfs, hoh = map(num, p)
            if hi > lo: out.append([lo, hi, mfj])
    return sorted({r[0]: r for r in out}.values())

def nj(path, year):
    t = open(path).read(); t = t[t.index(f"{year} NEW JERSEY TAX TABLE"):]
    out = {}
    for line in t.splitlines():
        p = line.split()
        if len(p) >= 4 and len(p) % 4 == 0 and all(TOK.match(x) for x in p):
            for i in range(0, len(p), 4):
                lo, hi, s, j = map(num, p[i:i + 4])
                if hi - lo == 50: out[lo] = [lo, hi, j]
    return [out[k] for k in sorted(out)]

def ny(path):
    t = open(path, encoding="utf-8", errors="ignore").read()
    out = {}
    for tr in re.findall(r"<tr.*?</tr>", t, re.S):
        c = [html.unescape(re.sub(r"<[^>]+>", "", x)).strip().replace("$", "") for x in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", tr, re.S)]
        if len(c) == 5 and all(TOK.match(x) for x in c):
            lo, hi, s, mfj, hoh = map(num, c)
            out[lo] = [lo, hi, mfj]
    return [out[k] for k in sorted(out)]

D = lambda f: os.path.join(DOCS, f)
SRC = {
    "irs2025": lambda: irs(D("www.irs.gov_pub_irs-pdf_i1040gi.txt"), "2025 Tax Table"),
    "irs2026": lambda: irs(D("www.irs.gov_pub_irs-pdf_i1040tt.txt"), "See the instructions for line 16 to see if you must use the Tax Table"),
    "nj2025": lambda: nj(D("www.nj.gov_treasury_taxation_pdf_other_forms_tgi-ee_2025_1040i.txt"), 2025),
    "nj2026": lambda: nj(D("1040i.txt"), 2026),
    "ny2025": lambda: ny(D("ny_table_2025.htm")),
}
OUTF = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "official_tables.json")
tables = json.load(open(OUTF))["tables"] if os.path.exists(OUTF) else {}
for k, f in SRC.items():
    try: tables[k] = f()
    except FileNotFoundError: print(k, "extract missing; kept", len(tables.get(k, [])), "existing rows")
for k, rows in tables.items():
    gaps = [(a[1], b[0]) for a, b in zip(rows, rows[1:]) if a[1] != b[0]]
    print(k, len(rows), "rows", rows[0][:2], "..", rows[-1][:2], "gaps:", gaps[:5])
json.dump({"sources": __doc__, "tables": tables}, open(OUTF, "w"))
print("wrote", OUTF)
