"""Checks for the filing statuses single, hoh (head of household) and separate (married filing separately).
Used by compare.py. Two kinds of rows:
  - engine rows (same shape as the joint rows): engine value of one return vs a tool or an official-table / hand check.
    Separate returns are compared one by one ("MS001#1" = Spouse 1's return, "MS001#2" = Spouse 2's), plus the two
    pair-rule choices of the household (draft spec section 6 and 8 pair rules).
  - tool rows (no engine needed): each tool vs the official tables and hand worksheets on that tool's own lines, and
    tool vs tool on the same inputs. They show the harness and the tools before the engine supports a status.
Every status-dependent constant below is from the official schedules quoted in docs/spec.md section 14 (14.1 to 14.3)
section 14 (research 14, 15, 16); the official table rows come from data/official_tables.json."""
import glob, json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
TABLES = json.load(open(os.path.join(HERE, "data", "official_tables.json")))["tables"]
NEW = ("single", "hoh", "separate")


def rhu(x):
    if x is None or isinstance(x, str): return None
    s = -1 if x < 0 else 1
    return s * math.floor(abs(x) + 0.5 + 1e-9)


def lookup(rows, x):
    lo, hi = 0, len(rows) - 1
    while lo <= hi:
        m = (lo + hi) // 2
        if x < rows[m][0]: hi = m - 1
        elif x >= rows[m][1]: lo = m + 1
        else: return rows[m][2]
    return None


# ---- federal (draft 14.1: rate schedules; Tax Table rows from the official tables) ----
FED = {
    ("single", 2025): [(0, .10), (11925, .12), (48475, .22), (103350, .24), (197300, .32), (250525, .35), (626350, .37)],
    ("hoh", 2025): [(0, .10), (17000, .12), (64850, .22), (103350, .24), (197300, .32), (250500, .35), (626350, .37)],
    ("separate", 2025): [(0, .10), (11925, .12), (48475, .22), (103350, .24), (197300, .32), (250525, .35), (375800, .37)],
    ("single", 2026): [(0, .10), (12400, .12), (50400, .22), (105700, .24), (201775, .32), (256225, .35), (640600, .37)],
    ("hoh", 2026): [(0, .10), (17700, .12), (67450, .22), (105700, .24), (201750, .32), (256200, .35), (640600, .37)],
    ("separate", 2026): [(0, .10), (12400, .12), (50400, .22), (105700, .24), (201775, .32), (256225, .35), (384350, .37)],
}
QDS = {("single", 2025): (48350, 533400), ("hoh", 2025): (64750, 566700), ("separate", 2025): (48350, 300000),
       ("single", 2026): (49450, 545500), ("hoh", 2026): (66200, 579600), ("separate", 2026): (49450, 306850)}
STD = {("single", 2025): 15750, ("hoh", 2025): 23625, ("separate", 2025): 15750,
       ("single", 2026): 16100, ("hoh", 2026): 24150, ("separate", 2026): 16100}


def fed_table(st, y):
    return TABLES.get(f"irs{y}_{st}")


def fed_formula(x, st, y):
    t = 0.0; br = FED[(st, y)]
    for i, (lo, r) in enumerate(br):
        hi = br[i + 1][0] if i + 1 < len(br) else float("inf")
        if x > lo: t += r * (min(x, hi) - lo)
    return t


def fed_tax_cents(x, st, y, formula=False):
    if x < 100000 and not formula:
        tb = fed_table(st, y)
        return lookup(tb, x) if tb else None
    return fed_formula(x, st, y)


def qdcgt(ti, qd, gain, st, y, formula=False):
    z, f = QDS[(st, y)]
    l4 = qd + gain; l5 = max(0, ti - l4); l7 = min(ti, z); l8 = min(l5, l7); l9 = l7 - l8; l10 = min(ti, l4)
    l12 = l10 - l9; l14 = min(ti, f); l16 = max(0, l14 - (l5 + l9)); l17 = min(l12, l16); l18 = .15 * l17
    l20 = l10 - (l9 + l17); l21 = .20 * l20
    a, b = fed_tax_cents(l5, st, y, formula), fed_tax_cents(ti, st, y, formula)
    if a is None or b is None: return None
    return rhu(min(l18 + l21 + a, b))


# ---- New Jersey (draft 14.3 Table A; hoh uses the joint column and Table B) ----
NJ_A = [(0, .014, 0), (20000, .0175, 70), (35000, .035, 682.5), (40000, .05525, 1492.5), (75000, .0637, 2126.25),
        (500000, .0897, 15126.25), (1000000, .1075, 32926.25)]
NJ_B = [(0, .014, 0), (20000, .0175, 70), (50000, .0245, 420), (70000, .035, 1154.5), (80000, .05525, 2775),
        (150000, .0637, 4042.5), (500000, .0897, 17042.5), (1000000, .1075, 34842.5)]


def nj_tax(x, st, y, formula=False):
    if x is None: return None
    joint_col = st in ("hoh", "joint")
    if x < 100000 and not formula:
        tb = TABLES.get(f"nj{y}" if joint_col else f"nj{y}_single")
        return lookup(tb, x) if tb else None
    sch = NJ_B if joint_col else NJ_A
    if x <= 0: return 0
    row = [r for r in sch if x > r[0]][-1]
    return rhu(x * row[1] - row[2])


def nj_sched_raw(x, st):
    sch = NJ_B if st in ("hoh", "joint") else NJ_A
    if x <= 0: return 0.0
    row = [r for r in sch if x > r[0]][-1]
    return x * row[1] - row[2]


def ots_nj_table(x, st):
    """OpenTaxSolver NJ TaxRateFunction (ots_2024_NJ_1040.cpp lines 109-115): below 100,000 the rate formula at the midpoint of
    the $50 band found with k = (income - 0.000001) / 50, rounded with (int)(tax + 0.5)."""
    if x >= 100000: return rhu(nj_sched_raw(x, st))
    k = math.floor((x - 0.000001) / 50)
    return int(nj_sched_raw(50 * k + 25, st) + 0.5)


# ---- New York 2025 (draft 14.2; IT-203-I 2025 schedules, published whole-dollar bases, worksheets 7-16) ----
NY_S = {"single": [(0, 0, .04), (8500, 340, .045), (11700, 484, .0525), (13900, 600, .055), (80650, 4271, .06), (215400, 12356, .0685),
                   (1077550, 71413, .0965), (5000000, 449929, .103), (25000000, 2509929, .109)],
        "hoh": [(0, 0, .04), (12800, 512, .045), (17650, 730, .0525), (20900, 901, .055), (107650, 5672, .06), (269300, 15371, .0685),
                (1616450, 107651, .0965), (5000000, 434163, .103), (25000000, 2494163, .109)]}
NY_FIRST = {"single": 215400, "hoh": 269300}
NY_WS = {"single": [(215400, 568, 1831), (1077550, 2399, 30172), (5000000, 32571, 32500)],
         "hoh": [(269300, 787, 2289), (1616450, 3076, 45261), (5000000, 48337, 32500)]}


def ny_sched(ti, col):
    lo, base, r = [s for s in NY_S[col] if ti > s[0]][-1] if ti > 0 else NY_S[col][0]
    return base + r * (ti - lo)


def ny2025_base(ti, agi, st, formula=False):
    col = "hoh" if st == "hoh" else "single"
    if ti is None or agi is None: return None
    if agi <= 107650:
        if ti < 65000 and not formula:
            tb = TABLES.get(f"ny2025_{col}")
            return lookup(tb, ti) if tb else None
        return rhu(ny_sched(ti, col))
    if agi > 25000000: return rhu(ti * .109)
    if ti <= NY_FIRST[col]:
        flat = ti * .06
        if agi >= 157650: return rhu(flat)
        s = ny_sched(ti, col); return rhu(s + (flat - s) * round((agi - 107650) / 50000, 4))
    lo, rb, ib = [w for w in NY_WS[col] if ti > w[0]][-1]
    return rhu(ny_sched(ti, col) + rb + ib * round(min(agi - lo, 50000) / 50000, 4))


# ---- loading ----
def load_oracles(y):
    rows = {}
    for p in sorted(glob.glob(os.path.join(OUT, f"oracles_{y}_*.json"))):
        if "_partial" in p: continue
        for r in json.load(open(p)): rows[r["id"]] = r
    return rows


def g(d, k):
    v = d.get(k) if d else None
    return None if isinstance(v, str) else v


def pick_mode(r, tool, mode):
    d = r.get(tool) or {}
    if not d: return None
    if mode in d: return d[mode]
    return d.get("free") or next(iter(d.values()))


def pe_fed_total(p):
    if g(p, "income_tax") is None or g(p, "additional_medicare_tax") is None: return None
    return p["income_tax"] + p["additional_medicare_tax"]


def tc_fed_total(t):
    if g(t, "iitax") is None or g(t, "ptax_amc") is None: return None
    return t["iitax"] + t["ptax_amc"]


def tool_pair_choice(rets, tool):
    """Pair rule run with a tool: both returns forced standard, then both forced itemize; lower total wins, tie standard."""
    tot = {}
    for m in ("std", "itm"):
        s = 0
        for r in rets:
            t = (r.get(tool) or {}).get(m)
            v = pe_fed_total(t) if tool == "pe_nj" else tc_fed_total(t)
            if v is None: return None
            s += v
        tot[m] = s
    return ("itemize" if tot["itm"] < tot["std"] - 1e-9 else "standard"), tot


def ny_alloc_pct(r, fed_agi):
    p = r["person"]
    if p["ws"] != "NY" or not fed_agi or fed_agi <= 0: return 0.0
    nysrc = rhu(p["box1"] + r["derived"]["line26"])
    return round(nysrc / rhu(fed_agi) + 1e-12, 4)


def ny_pair_choice(rets):
    """New York pair rule run with PE (both NY returns standard, then both itemize): lower sum of allocated NY tax wins.
    Allocated tax = round(max(0, line 38 - household credit) x income percentage); percentage from this return's NY wages
    and PE's federal AGI."""
    tot = {}
    for m in ("std", "itm"):
        s = 0
        for r in rets:
            ny = (r.get("pe_ny") or {}).get(m); fed = pick_mode(r, "pe_nj", "std")
            if not ny or g(ny, "ny_main_income_tax") is None: return None
            base = max(0, rhu(ny["ny_main_income_tax"] + ny["ny_supplemental_tax"]) - rhu(g(ny, "ny_household_credit") or 0))
            s += rhu(base * ny_alloc_pct(r, g(fed, "adjusted_gross_income")))
        tot[m] = s
    return ("itemize" if tot["itm"] < tot["std"] else "standard"), tot


# ---- Schedule A line 5e (draft section 6 SALT row; research 14 S9, S10, S30) ----
SALT_L1 = {2025: 40000, 2026: 40400}
SALT_TH = {2025: 500000, 2026: 505000}


def salt_hand(l5d, agi, st, y):
    th = SALT_TH[y] / 2 if st == "separate" else SALT_TH[y]
    l8 = SALT_L1[y] - 0.30 * max(0, agi - th); l9 = max(l8, 10000)
    return rhu(min(l9 / 2, l5d)) if st == "separate" else rhu(min(l9, l5d))


HHC = json.load(open(os.path.join(HERE, "..", "oracle-data", "ny-household-credit-2025.json")))


def ny_hh_credit_2025(agi, st, size):
    """IT-203-I 2025 p.20 household credit tables (over / not over; tests/oracle-data/ny-household-credit-2025.json)."""
    t = HHC["table1_single" if st == "single" else "table3_mfs" if st == "separate" else "table2_mfj_hoh_qss"]
    if agi > t["no_credit_over"]: return 0
    row = next(r for r in t["rows"] if (r["over"] is None or agi > r["over"]) and agi <= r["not_over"])
    if "credit" in row: return row["credit"]
    v = row["by_household_size"]
    return v[size - 1] if size <= 7 else v[6] + (size - 7) * row["each_additional_over_7"]


def ots_hh_credit(agi, st, size):
    """OpenTaxSolver IT-201 household credit (ots_2024_NY_IT201.cpp lines 1541-1571): 'L[19] < edge' tests and a per-person step."""
    e = size
    if st == "single":
        for edge, c in ((5000, 75), (6000, 60), (7000, 50), (20000, 45), (25000, 40), (28000, 20)):
            if agi < edge: return c
        return 0
    rows = [(5000, 90, 15), (6000, 75, 15), (7000, 65, 15), (20000, 60, 15), (22000, 60, 10), (25000, 50, 10), (28000, 40, 5), (32000, 20, 5)]
    if st == "separate":   # own federal AGI (L19) only, and half amounts with 8 / 5 / 3 per extra person
        rows = [(5000, 45, 8), (6000, 37.5, 8), (7000, 32.5, 8), (20000, 30, 8), (22000, 30, 5), (25000, 25, 5), (28000, 20, 3), (32000, 10, 3)]
    for edge, b, a in rows:
        if agi < edge: return b + a * (e - 1)
    return 0


TCTX = {}   # (year, return id) -> oracle return record, for diagnoses of tool rows


# ---- tool rows (no engine): every tool against the official tables / hand worksheets and against the other tools ----
def tool_rows(y, scen):
    out = []
    orc = load_oracles(y)
    def T(sid, st, line, left, lv, right, rv, note="", formula=None, income=None, agi=None):
        """formula: the same official computation with the rate schedule on the exact income instead of the table row."""
        if lv is None or rv is None or isinstance(lv, str) or isinstance(rv, str): return
        a, b = (lv if isinstance(lv, bool) else rhu(lv)), (rv if isinstance(rv, bool) else rhu(rv))
        out.append(dict(year=y, id=sid, status=st, line=line, left=left, left_value=a, right=right, right_value=b,
                        diff=(0 if a == b else 1) if isinstance(a, bool) else a - b, match=a == b, note=note,
                        formula_value=None if formula is None else rhu(formula), income=income, agi=agi))
    for sid, row in orc.items():
        st = row["status"]; inp = scen[sid]["input"]
        rets = row["returns"]
        for r in rets:
            rid = sid if st != "separate" else f"{sid}#{r['i'] + 1}"
            TCTX[(y, rid)] = r
            modes = ("std", "itm") if st == "separate" else ("free",)
            l5d = r["engine_inputs"]["salt"] + r["derived"]["ptax_fed"]
            for m in modes:
                p = (r.get("pe_nj") or {}).get(m); t = (r.get("tc") or {}).get(m)
                tag = "" if m == "free" else f" [{m}]"
                if m != "std" and p and g(p, "adjusted_gross_income") is not None:
                    T(rid, st, "fed_salt_deduction" + tag, "PE", g(p, "salt_deduction"), "Hand SALT worksheet (draft section 6)",
                      salt_hand(l5d, rhu(p["adjusted_gross_income"]), st, y))
                    l26 = g(p, "taxable_dependent_care_benefits")
                    if l26 is not None:
                        T(rid, st, "fed_form2441_line26" + tag, "PE", l26, "Hand Form 2441 Part III (draft section 6, from inputs)",
                          r["derived"]["line26"])
                if t and g(t, "c00100") is not None and (m == "itm" or (m == "free" and (g(t, "c04470") or 0) > 0)):
                    T(rid, st, "fed_salt_deduction" + tag, "TC", g(t, "c18300"), "Hand SALT worksheet (draft section 6)",
                      salt_hand(l5d, rhu(t["c00100"]), st, y))
            ofd0 = (r.get("ots") or {}).get("fed")
            if ofd0 and g(ofd0, "A7") is not None:
                agi_o = g(ofd0, "L11b") if g(ofd0, "L11b") is not None else g(ofd0, "L11")
                if agi_o is not None:
                    T(rid, st, "fed_salt_deduction", "OTS", ofd0["A7"], "Hand SALT worksheet (draft section 6)", salt_hand(l5d, rhu(agi_o), st, y))
            for m in modes:
                p = (r.get("pe_nj") or {}).get(m); t = (r.get("tc") or {}).get(m)
                tag = "" if m == "free" else f" [{m}]"
                if not p or not t: continue
                # same inputs, PE vs TC
                for line, pk, tk in [("fed_agi", "adjusted_gross_income", "c00100"), ("fed_taxable_income", "taxable_income", "c04800"),
                                     ("fed_regular_tax", "regular_tax_before_credits", "taxbc"), ("fed_amt", "alternative_minimum_tax", "c09600"),
                                     ("fed_care_credit", "capped_cdcc", "c07180"), ("fed_actc", "refundable_ctc", "c11070"),
                                     ("fed_eitc", "eitc", "eitc"), ("fed_niit", "net_investment_income_tax", "niit"),
                                     ("fed_addl_medicare", "additional_medicare_tax", "ptax_amc")]:
                    T(rid, st, line + tag, "PE", g(p, pk), "TC", g(t, tk))
                if g(p, "non_refundable_ctc") is not None and g(p, "ctc_tax_liability_after_preceding_credits") is not None and g(t, "c07220") is not None:
                    T(rid, st, "fed_ctc_nonrefundable" + tag, "PE", min(p["non_refundable_ctc"], max(0, p["ctc_tax_liability_after_preceding_credits"])),
                      "TC", t["c07220"] + (g(t, "odc") or 0))
                T(rid, st, "fed_total_tax" + tag, "PE", pe_fed_total(p), "TC", tc_fed_total(t))
                # each tool's regular tax against the official Tax Table / Tax Computation Worksheet on its own taxable income
                q = r["derived"]["qualDiv"] + max(0, r["derived"]["lt"] + min(0, r["derived"]["st"]))
                for name, ti, rt in (("PE", g(p, "taxable_income"), g(p, "regular_tax_before_credits")),
                                     ("TC", g(t, "c04800"), g(t, "taxbc"))):
                    if ti is None or rt is None: continue
                    ti = rhu(ti)
                    if q > 0:
                        ok = r["derived"]["st"] >= 0
                        off = qdcgt(ti, r["derived"]["qualDiv"], r["derived"]["lt"], st, y) if ok else None
                        fml = qdcgt(ti, r["derived"]["qualDiv"], r["derived"]["lt"], st, y, True) if ok else None
                    else:
                        off = rhu(fed_tax_cents(ti, st, y)) if fed_tax_cents(ti, st, y) is not None else None
                        fml = fed_formula(ti, st, y)
                    T(rid, st, "fed_regular_tax" + tag, name, rt, "Official IRS Tax Table / QDCGT worksheet (status column)", off, formula=fml, income=ti)
            # NJ: PE vs official table, PE vs OTS
            pnj = pick_mode(r, "pe_nj", "std")
            if r.get("pe_njp"): pnj = dict(pnj, **{k: v for k, v in r["pe_njp"].items() if k.startswith("nj_")})
            if pnj and g(pnj, "nj_taxable_income") is not None:
                x = rhu(pnj["nj_taxable_income"])   # PE's nj_main_income_tax is before the no-tax threshold (applied later in PE)
                T(rid, st, "nj_tax_before_credits", "PE", g(pnj, "nj_main_income_tax"), "Official NJ table / rate schedule (status column)",
                  nj_tax(x, st, y), formula=nj_tax(x, st, y, True), income=x)
            o = r.get("ots") or {}
            onj, ofd, ony = o.get("nj"), o.get("fed"), o.get("ny")
            if onj and g(onj, "L42") is not None:
                x = rhu(onj["L42"]); thr = 20000 if st == "hoh" else 10000   # NJ-1040 line 43 is 0 at or below the no-tax threshold
                below = (g(onj, "L29") or 0) <= thr
                T(rid, st, "nj_tax_before_credits", "OTS", g(onj, "L43"), "Official NJ table / rate schedule (status column)",
                  0 if below else nj_tax(x, st, y), formula=0 if below else nj_tax(x, st, y, True), income=x)
                for line, pk, ok in [("nj_gross_income", "nj_agi", "L29"), ("nj_exemptions", "nj_total_exemptions", "L13"),
                                     ("nj_property_deduction", "nj_property_tax_deduction", "L41"), ("nj_taxable_income", "nj_taxable_income", "L42"),
                                     ("nj_tax_before_credits", "nj_main_income_tax", "L43")]:
                    T(rid, st, line, "PE", g(pnj, pk), "OTS", g(onj, ok) or 0 if ok == "L41" else g(onj, ok))
            if ofd:
                ots_item = bool(g(ofd, "Itemizing"))
                m = ("itm" if ots_item else "std") if st == "separate" else "free"
                p = (r.get("pe_nj") or {}).get(m); t = (r.get("tc") or {}).get(m)
                for line, pk, ok in [("fed_agi", "adjusted_gross_income", "L11b"), ("fed_taxable_income", "taxable_income", "L15"),
                                     ("fed_regular_tax", "regular_tax_before_credits", "L16"), ("fed_salt_deduction", "salt_deduction", "A7")]:
                    T(rid, st, line, "PE", g(p, pk), "OTS", g(ofd, ok) if not (ok == "L11b" and g(ofd, ok) is None) else g(ofd, "L11"))
                if g(ofd, "L15") is not None and g(ofd, "L16") is not None:
                    ti = rhu(ofd["L15"]); dq = r["derived"]
                    off = qdcgt(ti, dq["qualDiv"], dq["lt"], st, y) if (dq["qualDiv"] + dq["lt"]) > 0 else (
                        rhu(fed_tax_cents(ti, st, y)) if fed_tax_cents(ti, st, y) is not None else None)
                    T(rid, st, "fed_regular_tax", "OTS", ofd["L16"], "Official IRS Tax Table / QDCGT worksheet (status column)", off)
            # NY resident basis: PE vs OTS and both vs the official 2025 table / worksheets
            pny = pick_mode(r, "pe_ny", "std")
            if pny and g(pny, "ny_taxable_income") is not None:
                pt = rhu(pny["ny_main_income_tax"] + pny["ny_supplemental_tax"])
                if y == 2025:
                    a_ = (rhu(pny["ny_taxable_income"]), rhu(g(pny, "ny_agi")), st)
                    T(rid, st, "ny_tax_before_credits", "PE", pt, "Official NY table / IT-203-I worksheets (status, hand)",
                      ny2025_base(*a_), formula=ny2025_base(*a_, formula=True), income=a_[0], agi=a_[1])
                if ony and g(ony, "L38") is not None and (st != "separate" or "free" in (r.get("pe_ny") or {})):
                    for line, pk, ok in [("ny_deduction", "ny_deductions", "L34"), ("ny_exemptions", "ny_exemptions", "L36"),
                                         ("ny_taxable_income", "ny_taxable_income", "L38")]:
                        T(rid, st, line, "PE", g(pny, pk), "OTS", g(ony, ok))
                    T(rid, st, "ny_tax_before_credits", "PE", pt, "OTS", g(ony, "L39"))
                    if st != "separate": T(rid, st, "ny_household_credit", "PE", g(pny, "ny_household_credit"), "OTS", g(ony, "L40"))
                sep = st == "separate" and "other_agi" in r["derived"]
                if y == 2025 and (st != "separate" or sep) and g(pny, "ny_household_credit") is not None:
                    fa = rhu(g(pick_mode(r, "pe_nj", "std"), "adjusted_gross_income") or 0) + (r["derived"]["other_agi"] if sep else 0)
                    size = 1 + len(r["deps"]) + (r["derived"]["other_size"] if sep else 0)
                    T(rid, st, "ny_household_credit", "PE", pny["ny_household_credit"], "Official NY household credit table (IT-203-I p.20)",
                      ny_hh_credit_2025(fa, st, size), income=fa, agi=size)
            if ony and y == 2025 and g(ony, "L40") is not None and (st != "separate" or "other_agi" in r["derived"]):
                own = rhu(g(ony, "L19") if g(ony, "L19") is not None else 0)
                sep = st == "separate"
                fa = own + (r["derived"]["other_agi"] if sep else 0); size = 1 + len(r["deps"]) + (r["derived"]["other_size"] if sep else 0)
                T(rid, st, "ny_household_credit", "OTS", ony["L40"], "Official NY household credit table (IT-203-I p.20)",
                  ny_hh_credit_2025(fa, st, size), income=fa, agi=size, note=f"own AGI {own}; OTS household size input {1 + len(r['deps'])}")
            if ony and g(ony, "L38") is not None and y == 2025 and r["person"]["ws"] == "NY":
                a_ = (rhu(ony["L38"]), rhu(g(ony, "L33") or g(ony, "L19")), st)
                T(rid, st, "ny_tax_before_credits", "OTS", g(ony, "L39"), "Official NY table / IT-203-I worksheets (status, hand)",
                  ny2025_base(*a_), formula=ny2025_base(*a_, formula=True), income=a_[0], agi=a_[1])
        if st == "separate":
            pc = tool_pair_choice(rets, "pe_nj"); tcc = tool_pair_choice(rets, "tc")
            if pc and tcc: T(sid, st, "federal pair choice (both itemize = 1)", "PE", pc[0] == "itemize", "TC", tcc[0] == "itemize")
    return out


# ---- engine rows: engine return vs tools / official / hand (only when the engine returns this status) ----
def eng_return(en, st, i):
    if not en or "error" in en or en.get("filingStatus") != st: return None
    if st == "separate":
        try: return en["returns"][i]["values"], en["detail"]["returns"][i]
        except (KeyError, IndexError, TypeError): return None
    return en["values"], en["detail"]


def engine_rows(y, scen, eng, add, ctx):
    """add(year, rid, line, engine, oracle, oracle_value, note) appends a comparison row (compare.add). ctx collects per-return
    context for diagnoses. Returns (households compared, households without engine support, stale households)."""
    orc = load_oracles(y)
    done, missing, stale_ids = 0, [], []
    for sid, row in orc.items():
        st = row["status"]; inp = scen[sid]["input"]; en = eng.get(sid)
        if eng_return(en, st, 0) is None: missing.append(sid); continue
        if any(r["engine_inputs"]["source"] != "engine" or abs(r["engine_inputs"]["salt"] - _salt(en, st, r["i"])) > 0.005 or
               abs(r["engine_inputs"]["coj9a"] - (eng_return(en, st, r["i"])[0].get("ny_tax") or 0)) > 0.005 for r in row["returns"]):
            stale_ids.append(sid); continue
        done += 1
        pair = ((en.get("detail") or {}).get("pairChoice") or {}) if st == "separate" else {}
        fmode = {"standard": "std", "itemize": "itm"}.get(pair.get("federal"), "std") if st == "separate" else "free"
        nymode = {"standard": "std", "itemize": "itm"}.get(pair.get("ny"))
        if st == "separate":
            pc = tool_pair_choice(row["returns"], "pe_nj")
            if pc: add(y, sid, "fed_pair_choice (itemize = 1)", pair.get("federal") == "itemize", "PE (both forced each way)", pc[0] == "itemize",
                       note=f"PE totals std {pc[1]['std']:.2f} / itm {pc[1]['itm']:.2f}")
            tcc = tool_pair_choice(row["returns"], "tc")
            if tcc: add(y, sid, "fed_pair_choice (itemize = 1)", pair.get("federal") == "itemize", "TC (both forced each way)", tcc[0] == "itemize",
                        note=f"TC totals std {tcc[1]['std']:.2f} / itm {tcc[1]['itm']:.2f}")
            if all(r["person"]["ws"] == "NY" for r in row["returns"]):
                nc = ny_pair_choice(row["returns"])
                if nc: add(y, sid, "ny_pair_choice (itemize = 1)", pair.get("ny") == "itemize", "PE NY (both forced each way)", nc[0] == "itemize",
                           note=f"allocated NY tax std {nc[1]['std']} / itm {nc[1]['itm']}")
        for r in row["returns"]:
            i = r["i"]; v, d = eng_return(en, st, i)
            rid = sid if st != "separate" else f"{sid}#{i + 1}"
            ctx[(y, rid)] = dict(values=v, detail=d, input=inp, status=st, ret=r, i=i)
            sfx = "ab"[i] if st == "separate" else "a"
            p = pick_mode(r, "pe_nj", fmode); t = pick_mode(r, "tc", fmode)
            pnj = pick_mode(r, "pe_nj", fmode)
            if r.get("pe_njp"): pnj = dict(pnj, **{k: val for k, val in r["pe_njp"].items() if k.startswith("nj_")})
            pny = pick_mode(r, "pe_ny", nymode or "free")
            A = lambda line, eng_v, orc_name, oval, note="": add(y, rid, line, eng_v, orc_name, oval, note)
            # federal
            for name, key in [("fed_agi", "adjusted_gross_income"), ("fed_taxable_income", "taxable_income"),
                              ("fed_regular_tax", "regular_tax_before_credits"), ("fed_amt", "alternative_minimum_tax"),
                              ("fed_care_credit", "capped_cdcc"), ("fed_actc", "refundable_ctc"), ("fed_eitc", "eitc"),
                              ("fed_niit", "net_investment_income_tax"), ("fed_addl_medicare", "additional_medicare_tax"),
                              ("fed_salt_deduction", "salt_deduction"), ("fed_itemizes", "tax_unit_itemizes")]:
                if name in v: A(name, v[name], "PE", g(p, key))
            if g(p, "non_refundable_ctc") is not None and g(p, "ctc_tax_liability_after_preceding_credits") is not None and "fed_ctc_nonrefundable" in v:
                A("fed_ctc_nonrefundable", v["fed_ctc_nonrefundable"], "PE", min(p["non_refundable_ctc"], max(0, p["ctc_tax_liability_after_preceding_credits"])))
            nonitem_cap = 1000
            if v.get("fed_itemizes"):
                A("fed_itemized_total", v.get("fed_itemized_total"), "PE", g(p, "itemized_taxable_income_deductions"))
                A("fed_itemized_total", v.get("fed_itemized_total"), "TC", g(t, "c04470"))
            elif "fed_std_deduction" in v:
                A("fed_std_deduction", v["fed_std_deduction"], "PE", None if g(p, "standard_deduction") is None else
                  p["standard_deduction"] + (min(r["derived"]["don"], nonitem_cap) if y == 2026 else 0), note="PE std + IRC 170(p) amount (2026)")
                A("fed_std_deduction", v["fed_std_deduction"], "TC", g(t, "standard"))
            for name, key in [("fed_agi", "c00100"), ("fed_taxable_income", "c04800"), ("fed_regular_tax", "taxbc"), ("fed_amt", "c09600"),
                              ("fed_care_credit", "c07180"), ("fed_actc", "c11070"), ("fed_eitc", "eitc"), ("fed_niit", "niit"),
                              ("fed_addl_medicare", "ptax_amc")]:
                if name in v: A(name, v[name], "TC", g(t, key))
            if g(t, "c07220") is not None and "fed_ctc_nonrefundable" in v: A("fed_ctc_nonrefundable", v["fed_ctc_nonrefundable"], "TC", t["c07220"] + t["odc"])
            if "fed_total_tax" in v:
                A("fed_total_tax", v["fed_total_tax"], "PE", pe_fed_total(p), note="PE income_tax + additional_medicare_tax")
                A("fed_total_tax", v["fed_total_tax"], "TC", tc_fed_total(t), note="TC iitax + ptax_amc")
            o = r.get("ots") or {}
            of, onj, ony = o.get("fed"), o.get("nj"), o.get("ny")
            if of:
                ots_item = bool(g(of, "Itemizing"))
                comparable = st != "separate" or ots_item == bool(v.get("fed_itemizes"))
                if comparable:
                    A("fed_agi", v["fed_agi"], "OTS", g(of, "L11b") if g(of, "L11b") is not None else g(of, "L11"))
                    A("fed_taxable_income", v["fed_taxable_income"], "OTS", g(of, "L15")); A("fed_regular_tax", v["fed_regular_tax"], "OTS", g(of, "L16"))
                    A("fed_amt", v["fed_amt"], "OTS", g(of, "AMT_Form_6251_L11") or 0); A("fed_salt_deduction", v["fed_salt_deduction"], "OTS", g(of, "A7"))
                    A("fed_itemizes", v["fed_itemizes"], "OTS", g(of, "Itemizing"))
                    if v["fed_itemizes"]: A("fed_itemized_total", v["fed_itemized_total"], "OTS", g(of, "A17"))
                else:
                    ctx.setdefault("excluded", []).append((y, rid, "OTS federal", "OTS chooses itemizing for this return alone "
                                                           f"(Itemizing={int(ots_item)}); the separate pair rule chose {pair.get('federal')}; tenforty has no input to force it"))
            # hand: line 1z
            A("fed_wages", v.get("fed_wages"), "Hand (box 1 from inputs + line 26, own return)", rhu(r["person"]["box1"] + r["derived"]["line26"]))
            # official table / worksheet for line 16 on the engine's own taxable income
            ti = v.get("fed_taxable_income"); q = (d.get("federal") or {}).get("qdcgt")
            if ti is not None:
                if q: A("fed_regular_tax", v["fed_regular_tax"], "Official QDCGT worksheet + IRS Tax Table (hand)", qdcgt(ti, q["2"], q["3"], st, y))
                elif ti < 100000 and fed_table(st, y): A("fed_regular_tax", v["fed_regular_tax"], "Official IRS Tax Table", lookup(fed_table(st, y), ti))
            # payroll
            A(f"ss_{sfx}", v.get(f"ss_{sfx}"), "PE", (g(p, "employee_social_security_tax") or [None])[0] if isinstance(p.get("employee_social_security_tax"), list) else None)
            A(f"medicare_{sfx}", v.get(f"medicare_{sfx}"), "PE", (p.get("employee_medicare_tax") or [None])[0] if isinstance(p.get("employee_medicare_tax"), list) else None)
            # Schedule A line 5a (hand): this return's NY + NJ liability (withholding blank) + this return's state payroll contributions
            try:
                contrib = sum(x["stateContribs"] for x in d["payroll"])
                A("sched_a_line5a", d["stateIncomeTaxPaid"]["line5a"], "Hand formula (spec: Federal rules, SALT; own return)",
                  max(0, v["ny_tax"]) + max(0, v["nj_total_tax"]) + contrib)
            except (KeyError, TypeError):
                pass
            # New York
            if r["person"]["ws"] == "NY":
                if pny:
                    A("ny_deduction", v.get("ny_deduction"), "PE (resident)", g(pny, "ny_deductions"))
                    A("ny_exemptions", v.get("ny_exemptions"), "PE (resident)", g(pny, "ny_exemptions"))
                    A("ny_taxable_income", v.get("ny_taxable_income"), "PE (resident)", g(pny, "ny_taxable_income"))
                    if g(pny, "ny_main_income_tax") is not None:
                        A("ny_tax_before_credits", v.get("ny_tax_before_credits"), "PE (resident)", pny["ny_main_income_tax"] + pny["ny_supplemental_tax"])
                    ny = d.get("ny") or {}
                    if ny.get("it215"):
                        A("ny_eitc (IT-215 line 16)", ny["it215"].get("16"), "PE (resident)", g(pny, "ny_eitc"))
                        A("ny_household_credit (IT-215 line 15)", ny["it215"].get("15"), "PE (resident)", g(pny, "ny_household_credit"))
                    if "ny_household_credit" in v and inp.get("home", "NJ") != "NJ":   # draft section 13: 0 at a New Jersey home (IT-203 credit inside ny_credits)
                        A("ny_household_credit", v["ny_household_credit"], "PE (resident)", g(pny, "ny_household_credit"))
                    if y == 2025: A("ny_care_credit (IT-216 line 14)", (ny.get("it216") or {}).get("14", 0), "PE (resident)", g(pny, "ny_cdcc"))
                if ony and st != "separate":
                    A("ny_deduction", v.get("ny_deduction"), "OTS IT-201", g(ony, "L34"))
                    A("ny_exemptions", v.get("ny_exemptions"), "OTS IT-201", g(ony, "L36"))
                    A("ny_taxable_income", v.get("ny_taxable_income"), "OTS IT-201", g(ony, "L38"))
                    A("ny_tax_before_credits", v.get("ny_tax_before_credits"), "OTS IT-201", g(ony, "L39"))
                    if "ny_household_credit" in v and inp.get("home", "NJ") != "NJ":   # draft section 13: 0 at a New Jersey home (IT-203 credit inside ny_credits)
                        A("ny_household_credit", v["ny_household_credit"], "OTS IT-201", g(ony, "L40"))
                if y == 2025 and v.get("ny_taxable_income") is not None:
                    A("ny_tax_before_credits", v.get("ny_tax_before_credits"), "Official NY table / IT-203-I worksheets (hand)",
                      ny2025_base(v["ny_taxable_income"], v.get("ny_federal_agi"), st))
                nysrc = rhu(r["person"]["box1"] + r["derived"]["line26"])
                A("ny_source_income", v.get("ny_source_income"), "Hand (IT-203 line 31 NY column, own return)", nysrc)
                if v.get("fed_agi"):
                    pct = round(nysrc / v["fed_agi"] + 1e-12, 4) if v["fed_agi"] > 0 else 0
                    if v.get("ny_income_pct") is not None:
                        A("ny_income_pct x10000", round(v["ny_income_pct"] * 10000), "Hand round4(NY col / fed col)", round(pct * 10000))
                    if v.get("ny_base_tax") is not None:
                        A("ny_tax", v.get("ny_tax"), "Hand round(base tax x pct)", rhu(v["ny_base_tax"] * pct))
            else:
                A("ny_tax", v.get("ny_tax"), "Hand (no New York return: 0)", 0)
            # New Jersey
            A("nj_gross_income", v.get("nj_gross_income"), "PE", g(pnj, "nj_agi"))
            A("nj_exemptions", v.get("nj_exemptions"), "PE", g(pnj, "nj_total_exemptions"))
            A("nj_taxable_income", v.get("nj_taxable_income"), "PE", g(pnj, "nj_taxable_income"))
            A("nj_tax_before_credits", v.get("nj_tax_before_credits"), "PE", g(pnj, "nj_main_income_tax"))
            A("nj_property_deduction", v.get("nj_property_deduction"), "PE", g(pnj, "nj_property_tax_deduction"))
            A("nj_property_credit", v.get("nj_property_credit"), "PE", g(pnj, "nj_property_tax_credit"))
            A("nj_ctc", v.get("nj_ctc"), "PE", g(pnj, "nj_ctc")); A("nj_eitc", v.get("nj_eitc"), "PE", g(pnj, "nj_eitc"))
            A("nj_care_credit", v.get("nj_care_credit"), "PE", g(pnj, "nj_cdcc"))
            if r["person"]["ws"] != "NY": A("nj_total_tax", v.get("nj_total_tax"), "PE", g(pnj, "nj_income_tax"))
            if v.get("nj_taxable_income") is not None:
                thr = 20000 if st == "hoh" else 10000   # no-tax threshold by status (draft 14.3; N.J.S.A. 54A:2-4)
                A("nj_tax_before_credits", v.get("nj_tax_before_credits"), "Official NJ table / rate schedule",
                  0 if (v.get("nj_gross_income") or 0) <= thr else nj_tax(v["nj_taxable_income"], st, y))
            if onj:
                A("nj_gross_income", v.get("nj_gross_income"), "OTS NJ-1040", g(onj, "L29")); A("nj_exemptions", v.get("nj_exemptions"), "OTS NJ-1040", g(onj, "L13"))
                A("nj_property_deduction", v.get("nj_property_deduction"), "OTS NJ-1040", g(onj, "L41") or 0)
                A("nj_taxable_income", v.get("nj_taxable_income"), "OTS NJ-1040", g(onj, "L42"))
                A("nj_tax_before_credits", v.get("nj_tax_before_credits"), "OTS NJ-1040", g(onj, "L43"))
                A("nj_coj_credit", v.get("nj_coj_credit"), "OTS NJ-1040 + NJ-COJ", g(onj, "L44") or 0)
            if r["person"]["ws"] == "NY":
                try:
                    njL = d["nj"]["lines"]
                    l1 = min(rhu(r["person"]["box1"] + r["derived"]["line26"]), rhu(r["person"]["njw"]))
                    A("nj_income_taxed_by_ny", v.get("nj_income_taxed_by_ny"), "Hand (COJ line 1)", min(l1, v["nj_gross_income"]))
                    l1 = min(l1, njL["29"]); l3 = round(l1 / njL["29"] + 1e-12, 7) if njL["29"] > 0 else 0
                    l6 = max(0, njL["39"] - v["nj_property_deduction"]); l7 = nj_tax(l6, st, y); l8 = rhu(l7 * l3)
                    box9a = v["ny_tax"] if l1 >= v["ny_source_income"] else rhu(v["ny_tax"] * l1 / v["ny_source_income"])
                    A("nj_coj_credit", v.get("nj_coj_credit"), "Hand NJ-COJ (official NJ table, 7-decimal ratio)", min(l8, box9a, l7))
                except (KeyError, TypeError, ZeroDivisionError):
                    pass
            else:
                A("nj_coj_credit", v.get("nj_coj_credit"), "Hand NJ-COJ (official NJ table, 7-decimal ratio)", 0)
            # separate split (hand derivation from the draft's allocation rules), visible through per-return lines
            if st == "separate":
                dv = r["derived"]
                A("investment_income", v.get("investment_income"), "Hand (draft section 3 allocation, own share)",
                  rhu(dv["interest"] + dv["ordDiv"] + dv["st"] + dv["lt"]))
    return done, missing, stale_ids


def _salt(en, st, i):
    r = eng_return(en, st, i)
    try: return float(r[1]["stateIncomeTaxPaid"]["line5a"])
    except (KeyError, TypeError): return 0.0
