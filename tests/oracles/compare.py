"""Compare engine output with the oracle output and official-table / hand checks; writes results.md and out/comparisons.csv.
usage: compare.py   (needs out/engine_<y>.json, out/oracles_<y>.json for y in YEARS, and out/tables.json)"""
import csv, json, math, os
from collections import defaultdict, OrderedDict
from diagnoses import diagnose_all, klass, set_context, diagnose_tool_rows
import status_checks as SC_
import home_checks as HC_
from collections import Counter

YEARS = (2025, 2026)

LAST_FULL_RUN = "2026-12-10"   # date out/oracles_<year>*.json were last produced by run_all.sh
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
TABLES = json.load(open(os.path.join(HERE, "data", "official_tables.json")))["tables"]


def rhu(x):  # half-up to whole dollars (forms' rounding rule)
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


# ---- official schedules (constants from the published rate schedules; see README for the documents) ----
FED_BR = {2025: [(0, .10), (23850, .12), (96950, .22), (206700, .24), (394600, .32), (501050, .35), (751600, .37)],
          2026: [(0, .10), (24800, .12), (100800, .22), (211400, .24), (403550, .32), (512450, .35), (768700, .37)]}
QD = {2025: (96700, 600050), 2026: (98900, 613700)}  # I1040 QDCGT worksheet lines 6 / 13


def fed_formula(x, y):
    t = 0.0; br = FED_BR[y]
    for i, (lo, r) in enumerate(br):
        hi = br[i + 1][0] if i + 1 < len(br) else float("inf")
        if x > lo: t += r * (min(x, hi) - lo)
    return t


def fed_tax_cents(x, y):  # Tax Table below $100,000 (official rows), formula (= Tax Computation Worksheet) above
    return lookup(TABLES[f"irs{y}"], x) if x < 100000 else fed_formula(x, y)


def qdcgt(ti, qd, gain, y):  # I1040 Qualified Dividends and Capital Gain Tax Worksheet, cents kept, line 25 rounded
    z, f = QD[y]
    l4 = qd + gain; l5 = max(0, ti - l4); l7 = min(ti, z); l8 = min(l5, l7); l9 = l7 - l8; l10 = min(ti, l4)
    l12 = l10 - l9; l14 = min(ti, f); l16 = max(0, l14 - (l5 + l9)); l17 = min(l12, l16); l18 = .15 * l17
    l20 = l10 - (l9 + l17); l21 = .20 * l20
    return rhu(min(l18 + l21 + fed_tax_cents(l5, y), fed_tax_cents(ti, y)))


NJ_SCHED = [(0, .014, 0), (20000, .0175, 70), (50000, .0245, 420), (70000, .035, 1154.5), (80000, .05525, 2775),
            (150000, .0637, 4042.5), (500000, .0897, 17042.5), (1000000, .1075, 34842.5)]


def nj_tax(x, y):
    if x < 100000: return lookup(TABLES[f"nj{y}"], x)
    row = [r for r in NJ_SCHED if x > r[0]][-1]
    return rhu(x * row[1] - row[2])


# NY 2025, IT-203-I 2025 p.39-42: rate schedule (published whole-dollar bases) and tax computation worksheets 1-5 (MFJ)
NY_S = [(0, 0, .04), (17150, 686, .045), (23600, 976, .0525), (27900, 1202, .055), (161550, 8553, .06), (323200, 18252, .0685),
        (2155350, 143754, .0965), (5000000, 418263, .103), (25000000, 2478263, .109)]
NY_WS = [(161550, 333, 807), (323200, 1140, 2747), (2155350, 3887, 60350), (5000000, 64237, 32500)]


def ny_sched(ti):
    lo, base, r = [s for s in NY_S if ti > s[0]][-1] if ti > 0 else NY_S[0]
    return base + r * (ti - lo)


def ny2025_base(ti, agi):
    if agi <= 107650:
        if ti < 65000: return lookup(TABLES["ny2025"], ti)
        return rhu(ny_sched(ti))
    if agi > 25000000: return rhu(ti * .109)
    if ti <= 161550:
        flat = ti * .055
        if agi >= 157650: return rhu(flat)
        s = ny_sched(ti); return rhu(s + (flat - s) * round((agi - 107650) / 50000, 4))
    lo, rb, ib = [w for w in NY_WS if ti > w[0]][-1]
    return rhu(ny_sched(ti) + rb + ib * round(min(agi - lo, 50000) / 50000, 4))


# ---- comparisons ----
ROWS = []


STATUS_OF = lambda sid: {"SG": "single", "HH": "hoh", "MS": "separate"}.get(sid[:2], "joint")


def add(year, sid, line, eng, oracle, oval, note=""):
    if oval is None or isinstance(oval, str) or eng is None: return
    ev = eng if isinstance(eng, bool) else eng
    ov = bool(oval) if isinstance(eng, bool) else rhu(oval)
    ROWS.append(dict(year=year, id=sid, status=STATUS_OF(sid), home="NJ", line=line, oracle=oracle, engine=ev, oracle_value=ov,
                     oracle_raw=oval, diff=(0 if isinstance(eng, bool) else ev - ov) if not isinstance(eng, bool) else (0 if ev == ov else 1),
                     match=(ev == ov), note=note))


def g(d, k):
    v = d.get(k) if d else None
    return None if isinstance(v, str) else v


def run_year(y):
    eng = {r["id"]: r for r in json.load(open(os.path.join(OUT, f"engine_{y}.json")))}
    orc = {r["id"]: r for r in json.load(open(os.path.join(OUT, f"oracles_{y}.json")))}
    scen = {s["id"]: s for s in json.load(open(os.path.join(OUT, f"scenarios_{y}.json")))}
    for sid, e in eng.items():
        if scen[sid]["input"].get("filingStatus", "joint") != "joint": continue   # new statuses: status_checks.py
        if "home" in scen[sid]["input"]: continue                                  # home households: home_checks.py
        v, d, inp = e["values"], e["detail"], scen[sid]["input"]
        o = orc.get(sid, {}); pn = o.get("pe_nj", {}); py = o.get("pe_ny"); t = o.get("tc", {}); ot = o.get("ots") or {}
        of, onj, ony = ot.get("fed"), ot.get("nj"), ot.get("ny")
        A = lambda *a, **k: add(y, sid, *a, **k)
        fd = d["federal"]
        # Federal
        for name, src, key in [("fed_agi", "PE", "adjusted_gross_income"), ("fed_taxable_income", "PE", "taxable_income"),
                               ("fed_regular_tax", "PE", "regular_tax_before_credits"), ("fed_amt", "PE", "alternative_minimum_tax"),
                               ("fed_care_credit", "PE", "capped_cdcc"), ("fed_actc", "PE", "refundable_ctc"), ("fed_eitc", "PE", "eitc"),
                               ("fed_niit", "PE", "net_investment_income_tax"), ("fed_addl_medicare", "PE", "additional_medicare_tax"),
                               ("fed_salt_deduction", "PE", "salt_deduction"), ("fed_itemizes", "PE", "tax_unit_itemizes")]:
            A(name, v[name], src, g(pn, key))
        if g(pn, "non_refundable_ctc") is not None and g(pn, "ctc_tax_liability_after_preceding_credits") is not None:
            A("fed_ctc_nonrefundable", v["fed_ctc_nonrefundable"], "PE", min(pn["non_refundable_ctc"], max(0, pn["ctc_tax_liability_after_preceding_credits"])))
        if v["fed_itemizes"]:
            A("fed_itemized_total", v["fed_itemized_total"], "PE", g(pn, "itemized_taxable_income_deductions"))
            A("fed_itemized_total", v["fed_itemized_total"], "TC", g(t, "c04470"))
            A("fed_charity_deduction", v["fed_charity_deduction"], "PE", g(pn, "charitable_deduction"))
            A("fed_charity_deduction", v["fed_charity_deduction"], "TC", g(t, "c19700"))
        else:
            A("fed_std_deduction", v["fed_std_deduction"], "PE", None if g(pn, "standard_deduction") is None else
              pn["standard_deduction"] + (min(inp["donations"], 2000) if y == 2026 else 0), note="PE std + IRC 170(p) amount (2026)")
            A("fed_std_deduction", v["fed_std_deduction"], "TC", g(t, "standard"))
        for name, key in [("fed_agi", "c00100"), ("fed_taxable_income", "c04800"), ("fed_regular_tax", "taxbc"), ("fed_amt", "c09600"),
                          ("fed_care_credit", "c07180"), ("fed_actc", "c11070"), ("fed_eitc", "eitc"), ("fed_niit", "niit"),
                          ("fed_addl_medicare", "ptax_amc")]:
            A(name, v[name], "TC", g(t, key))
        if g(t, "c07220") is not None: A("fed_ctc_nonrefundable", v["fed_ctc_nonrefundable"], "TC", t["c07220"] + t["odc"])
        # total federal tax (engine: line 22 + NIIT + Additional Medicare - ACTC - EIC)
        if g(pn, "income_tax") is not None and g(pn, "additional_medicare_tax") is not None:
            A("fed_total_tax", v["fed_total_tax"], "PE", pn["income_tax"] + pn["additional_medicare_tax"], note="PE income_tax + additional_medicare_tax")
        if g(t, "iitax") is not None and g(t, "ptax_amc") is not None:   # TC default soi_iitax=False moves Additional Medicare out of iitax
            A("fed_total_tax", v["fed_total_tax"], "TC", t["iitax"] + t["ptax_amc"], note="TC iitax + ptax_amc")
        if of:
            A("fed_agi", v["fed_agi"], "OTS", g(of, "L11b") if g(of, "L11b") is not None else g(of, "L11")); A("fed_taxable_income", v["fed_taxable_income"], "OTS", g(of, "L15"))
            A("fed_regular_tax", v["fed_regular_tax"], "OTS", g(of, "L16")); A("fed_amt", v["fed_amt"], "OTS", g(of, "AMT_Form_6251_L11") or 0)
            A("fed_salt_deduction", v["fed_salt_deduction"], "OTS", g(of, "A7"))
            A("fed_itemizes", v["fed_itemizes"], "OTS", g(of, "Itemizing"))
            if v["fed_itemizes"]: A("fed_itemized_total", v["fed_itemized_total"], "OTS", g(of, "A17"))
        # W-2 box 1 / line 1z from the inputs (spec: Wage definitions, HSA included) + Form 2441 line 26
        hsa = [(s.get("hsa", 0) if s["workState"] != "none" and s["salary"] > 0 else 0) for s in inp["spouses"]]
        dcx = [inp["dcfsa"]["amount"] if inp["dcfsa"]["spouse"] == i else 0 for i in range(2)]
        box1 = [(s["salary"] - s["k401"] - s["healthPremiums"] - hsa[i] - dcx[i]) if s["workState"] != "none" else 0 for i, s in enumerate(inp["spouses"])]
        A("fed_wages", v["fed_wages"], "Hand (box 1 from inputs + line 26)", rhu(sum(box1) + sum(w["taxableDcfsa"] for w in d["wages"])))
        # official table / official worksheet for line 16, on the engine's own taxable income
        ti = v["fed_taxable_income"]; q = fd.get("qdcgt")
        if q:
            A("fed_regular_tax", v["fed_regular_tax"], "Official QDCGT worksheet + IRS Tax Table (hand)", qdcgt(ti, q["2"], q["3"], y))
        elif ti < 100000:
            A("fed_regular_tax", v["fed_regular_tax"], "Official IRS Tax Table", lookup(TABLES[f"irs{y}"], ti))
        # Payroll
        for i, sfx in enumerate("ab"):
            A(f"ss_{sfx}", v[f"ss_{sfx}"], "PE", (pn.get("employee_social_security_tax") or [None, None])[i])
            A(f"medicare_{sfx}", v[f"medicare_{sfx}"], "PE", (pn.get("employee_medicare_tax") or [None, None])[i])
        if g(t, "ptax_oasdi") is not None: A("ss_a+ss_b", v["ss_a"] + v["ss_b"], "TC", t["ptax_oasdi"] / 2, note="TC employee+employer / 2")
        # Schedule A line 5a formula (hand): NY + NJ liability (withholding blank) + state payroll contributions, rounded once
        contrib = sum(p["stateContribs"] for p in d["payroll"])
        A("sched_a_line5a", d["stateIncomeTaxPaid"]["line5a"], "Hand formula (spec: Federal rules, SALT)", max(0, v["ny_tax"]) + max(0, v["nj_total_tax"]) + contrib)
        # New York
        anyny = any(s["workState"] == "NY" for s in inp["spouses"])
        if anyny:
            ny = d["ny"]; L = ny["lines"]
            if py:
                A("ny_deduction", v["ny_deduction"], "PE (resident)", g(py, "ny_deductions"))
                A("ny_exemptions", v["ny_exemptions"], "PE (resident)", g(py, "ny_exemptions"))
                A("ny_taxable_income", v["ny_taxable_income"], "PE (resident)", g(py, "ny_taxable_income"))
                if g(py, "ny_main_income_tax") is not None:
                    A("ny_tax_before_credits", v["ny_tax_before_credits"], "PE (resident)", py["ny_main_income_tax"] + py["ny_supplemental_tax"])
                if ny.get("it215"):   # PE ny_eitc is net of the household credit offset (IT-215 lines 13-16)
                    A("ny_eitc (IT-215 line 16)", ny["it215"]["16"], "PE (resident)", g(py, "ny_eitc"))
                    A("ny_household_credit (IT-215 line 15)", ny["it215"]["15"], "PE (resident)", g(py, "ny_household_credit"))
                if y == 2025: A("ny_care_credit (IT-216 line 14)", (ny.get("it216") or {}).get("14", 0), "PE (resident)", g(py, "ny_cdcc"))
            if ony:
                lim_ok = v["fed_agi"] <= 408850 or not v["ny_itemizes"]
                note = "" if lim_ok else "FAGI > 408,850 itemizer: OTS run lacks IT-196 line 41"
                A("ny_deduction", v["ny_deduction"], "OTS IT-201", g(ony, "L34"), note=note)
                A("ny_exemptions", v["ny_exemptions"], "OTS IT-201", g(ony, "L36"))
                A("ny_taxable_income", v["ny_taxable_income"], "OTS IT-201", g(ony, "L38"), note=note)
                A("ny_tax_before_credits", v["ny_tax_before_credits"], "OTS IT-201", g(ony, "L39"), note=note)
            if y == 2025:
                A("ny_tax_before_credits", v["ny_tax_before_credits"], "Official NY table / IT-203-I worksheets (hand)",
                  ny2025_base(v["ny_taxable_income"], v["ny_federal_agi"]))
            # IT-203 allocation (no oracle exists): recompute from the engine's own lines
            sp = [dict(s, dc=inp["dcfsa"]["amount"] if inp["dcfsa"]["spouse"] == i else 0) for i, s in enumerate(inp["spouses"])]
            nysrc = rhu(sum(s["salary"] - s["k401"] - s["healthPremiums"] - s["dc"] - hsa[i] + d["wages"][i]["taxableDcfsa"]
                            for i, s in enumerate(sp) if s["workState"] == "NY"))
            A("ny_source_income", v["ny_source_income"], "Hand (IT-203 line 31 NY column)", nysrc)
            pct = round(nysrc / v["fed_agi"] + 1e-12, 4) if v["fed_agi"] > 0 else 0
            A("ny_income_pct x10000", round(v["ny_income_pct"] * 10000), "Hand round4(NY col / fed col)", round(pct * 10000))
            A("ny_base_tax", v["ny_base_tax"], "Hand (line 38 - credits used)", max(0, v["ny_tax_before_credits"] - v["ny_credits"]))
            A("ny_tax", v["ny_tax"], "Hand round(base tax x pct)", rhu(v["ny_base_tax"] * pct))
        # New Jersey
        njL = d["nj"]["lines"]; pc = d["nj"]["propertyAndCoj"]
        A("nj_gross_income", v["nj_gross_income"], "PE", g(pn, "nj_agi"))
        A("nj_exemptions", v["nj_exemptions"], "PE", g(pn, "nj_total_exemptions"))
        A("nj_taxable_income", v["nj_taxable_income"], "PE", g(pn, "nj_taxable_income"))
        A("nj_tax_before_credits", v["nj_tax_before_credits"], "PE", g(pn, "nj_main_income_tax"))
        A("nj_property_deduction", v["nj_property_deduction"], "PE", g(pn, "nj_property_tax_deduction"))
        A("nj_property_credit", v["nj_property_credit"], "PE", g(pn, "nj_property_tax_credit"))
        A("nj_ctc", v["nj_ctc"], "PE", g(pn, "nj_ctc")); A("nj_eitc", v["nj_eitc"], "PE", g(pn, "nj_eitc"))
        A("nj_care_credit", v["nj_care_credit"], "PE", g(pn, "nj_cdcc"))
        if not any(s["workState"] == "NY" for s in inp["spouses"]):   # PE has no NJ-COJ, so only NJ-only households
            A("nj_total_tax", v["nj_total_tax"], "PE", g(pn, "nj_income_tax"))
        # NJ-1040 line 43 is 0 when line 29 is at or below the filing threshold (N.J.S.A. 54A:2-4; spec section 9, research 13)
        A("nj_tax_before_credits", v["nj_tax_before_credits"], "Official NJ table / rate schedule",
          0 if v["nj_gross_income"] <= 20000 else nj_tax(v["nj_taxable_income"], y))
        if onj:
            A("nj_gross_income", v["nj_gross_income"], "OTS NJ-1040", g(onj, "L29")); A("nj_exemptions", v["nj_exemptions"], "OTS NJ-1040", g(onj, "L13"))
            A("nj_property_deduction", v["nj_property_deduction"], "OTS NJ-1040", g(onj, "L41") or 0)
            A("nj_taxable_income", v["nj_taxable_income"], "OTS NJ-1040", g(onj, "L42"))
            A("nj_tax_before_credits", v["nj_tax_before_credits"], "OTS NJ-1040", g(onj, "L43"))
            A("nj_coj_credit", v["nj_coj_credit"], "OTS NJ-1040 + NJ-COJ", g(onj, "L44") or 0)
        if anyny:
            coj1 = o.get("ots", {}).get("coj1_input") if o.get("ots") else None
            sp = [dict(s, dc=inp["dcfsa"]["amount"] if inp["dcfsa"]["spouse"] == i else 0) for i, s in enumerate(inp["spouses"])]
            nyw = [dict(s, hsa=hsa[i]) for i, s in enumerate(sp) if s["workState"] == "NY"]
            line1 = min(rhu(sum(s["salary"] - s["k401"] - s["healthPremiums"] - s["dc"] - s["hsa"] for s in nyw)),
                        rhu(sum(s["salary"] - s["k401"] for s in nyw)))
            if v["ny_source_income"] > 0:
                A("nj_income_taxed_by_ny", v["nj_income_taxed_by_ny"], "Hand (COJ line 1)", min(line1, v["nj_gross_income"]))
                # Schedule NJ-COJ (NJ-1040-I 2025/2026 p.31): line 3 to 7 decimals; line 7 = tax on line 6 (official table / schedule)
                l1 = min(line1, njL["29"]); l3 = round(l1 / njL["29"] + 1e-12, 7) if njL["29"] > 0 else 0
                l6 = max(0, njL["39"] - v["nj_property_deduction"]); l7 = nj_tax(l6, y); l8 = rhu(l7 * l3)
                box9a = v["ny_tax"] if l1 >= v["ny_source_income"] else rhu(v["ny_tax"] * l1 / v["ny_source_income"])
                A("nj_coj_credit", v["nj_coj_credit"], "Hand NJ-COJ (official NJ table, 7-decimal ratio)", min(l8, box9a, l7))
            else:
                A("nj_coj_credit", v["nj_coj_credit"], "Hand NJ-COJ (official NJ table, 7-decimal ratio)", 0)


CTX, TOOLROWS, STATE, HOMEDONE, HOMEEXC = {}, [], {}, {}, []
for y in YEARS:
    run_year(y)
    eng_y = {r["id"]: r for r in json.load(open(os.path.join(OUT, f"engine_{y}.json")))}
    scen_y = {s["id"]: s for s in json.load(open(os.path.join(OUT, f"scenarios_{y}.json")))}
    STATE[y] = SC_.engine_rows(y, scen_y, eng_y, add, CTX)
    TOOLROWS += SC_.tool_rows(y, scen_y)
    HOMEDONE[y] = HC_.engine_rows(y, scen_y, eng_y, ROWS, CTX, HOMEEXC)
    TOOLROWS += [dict(r) for r in HC_.tool_rows(y, scen_y)]
for r in TOOLROWS: r.setdefault("home", "NJ")
set_context(CTX)
diagnose_tool_rows(TOOLROWS)    # first: engine rows of the new statuses reuse the tool rows' diagnoses
diagnose_all(ROWS)

# ---- write ----
with open(os.path.join(OUT, "comparisons.csv"), "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=list(ROWS[0].keys())); w.writeheader(); w.writerows(ROWS)
with open(os.path.join(OUT, "home_exclusions.csv"), "w", newline="") as f:
    w = csv.writer(f); w.writerow(["year", "return", "comparison", "reason"]); w.writerows(HOMEEXC)
if TOOLROWS:
    with open(os.path.join(OUT, "tool_comparisons.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(TOOLROWS[0].keys())); w.writeheader(); w.writerows(TOOLROWS)

from diagnoses import is_home
HROWS = [r for r in ROWS if is_home(r)]; ROWS = [r for r in ROWS if not is_home(r)]
HTOOL = [r for r in TOOLROWS if r["home"] != "NJ"]; TOOLROWS = [r for r in TOOLROWS if r["home"] == "NJ"]
tables = json.load(open(os.path.join(OUT, "tables.json")))
STATUSES = ("joint", "single", "hoh", "separate")
NAME = {"joint": "married filing jointly", "single": "single", "hoh": "head of household", "separate": "married filing separately"}
CLS = {"a": "(a) cause already in the previous results.md", "b": "(b) tool limitation or tool bug, new evidence",
       "c": "(c) documented SPEC choice, new", "d": "(d) UNEXPLAINED / possible calculator error"}
TOOL = lambda o: "PE" if o.startswith("PE") else "TC" if o.startswith("TC") else "OTS" if o.startswith("OTS") else "Official table / hand"
unexpl = [r for r in ROWS if not r["match"] and r["class"] == "d"]
unexpl_t = [r for r in TOOLROWS if not r["match"] and r["class"] == "d"]
unexpl_h = [r for r in HROWS if not r["match"] and r["class"] == "d"]
unexpl_ht = [r for r in HTOOL if not r["match"] and r["class"] == "d"]
HOMENAME = {"NYS": "New York State home", "NYC": "New York City home", "YK": "Yonkers home", "NJY": "New Jersey home, Yonkers job"}
hkey = lambda sid: sid.split("-")[0]
md = ["# Engine vs external oracles: results", "",
      "Generated by `compare.py` (see README.md for the rerun commands). Every number below comes from `out/comparisons.csv`,",
      "`out/tool_comparisons.csv` and `out/tables.json`. A match is whole-dollar equality after rounding the oracle half-up (forms round",
      "every line to whole dollars).", "",
      f"Tax years {', '.join(map(str, YEARS))}. Filing statuses: married filing jointly, single, head of household, married filing",
      f"separately (docs/spec.md). Last full run of the outside calculators: {LAST_FULL_RUN}. Tax year 2024",
      "results were removed when support for 2024 was dropped (the calculator covers 2025 and 2026 only).", ""]
md += ["## 0. Unexplained differences (listed first)", ""]
def _grouped(rows, title):
    out = [title, ""]
    if not rows: return out + ["None.", ""]
    g = OrderedDict()
    for r in rows:
        g.setdefault((r["diagnosis"].split(" (")[0][:400], r["line"]), []).append(r)
    out += ["| Line | Comparisons | Years | Example (year, return, oracle, engine, oracle value) | Diagnosis |", "|---|---|---|---|---|"]
    for (dg, ln), rs in g.items():
        ex = rs[0]
        out.append(f"| {ln} | {len(rs)} | {', '.join(sorted({str(x['year']) for x in rs}))} | {ex['year']} {ex['id']} {ex['oracle']}: "
                   f"{ex['engine']} vs {ex['oracle_value']} | {rs[0]['diagnosis']} |")
    return out + [""]
md += _grouped([r for r in HROWS if not r["match"] and r["class"] == "A"],
               "Homes: calculator rule wrong (class A; the draft rule, the official quote and the dollar effect are in the diagnosis):")
md += _grouped([r for r in HROWS if not r["match"] and r["class"] == "C"],
               "Homes: cannot be decided from the official text read (class C):")
md += ["Homes (New York State, New York City, Yonkers, New Jersey with a Yonkers job; section H), engine against a tool, an official",
       "table or a hand line, with no explanation (class d):", ""]
if unexpl_h:
    md += ["| Year | Home | Status | Scenario | Line | Oracle | Engine | Oracle value | Diff | Diagnosis |", "|---|---|---|---|---|---|---|---|---|---|"]
    md += [f"| {r['year']} | {hkey(r['id'])} | {r['status']} | {r['id']} | {r['line']} | {r['oracle']} | {r['engine']} | {r['oracle_value']} | {r['diff']} | {r['diagnosis']} |" for r in unexpl_h]
else:
    md.append("None.")
md += ["", "Homes, tool against tool or against an official table, with no explanation (class d; no engine):", ""]
if unexpl_ht:
    md += ["| Year | Home | Status | Scenario | Line | Left | Value | Right | Value | Diff | Diagnosis |", "|---|---|---|---|---|---|---|---|---|---|---|"]
    md += [f"| {r['year']} | {hkey(r['id'])} | {r['status']} | {r['id']} | {r['line']} | {r['left']} | {r['left_value']} | {r['right']} | {r['right_value']} | {r['diff']} | {r['diagnosis']} |" for r in unexpl_ht]
else:
    md.append("None.")
md += ["", "New Jersey home (the joint, single, head of household and separate households of the earlier rounds), engine against a tool, "
       "an official table or a hand check, with no explanation (class d):", ""]
if unexpl:
    md += ["| Year | Status | Scenario | Line | Oracle | Engine | Oracle value | Diff | Diagnosis |", "|---|---|---|---|---|---|---|---|---|"]
    md += [f"| {r['year']} | {r['status']} | {r['id']} | {r['line']} | {r['oracle']} | {r['engine']} | {r['oracle_value']} | {r['diff']} | {r['diagnosis']} |" for r in unexpl]
else:
    md.append("None among the engine comparisons that ran (see section 0b for what did not run).")
tables0 = json.load(open(os.path.join(OUT, "tables.json")))
tbad = {k: r for k, r in tables0.items() if "comparisons" in r and r["comparisons"] != r["matches"]}
md += ["", "Engine against the official tables (exhaustive checks, `check_tables.js`), mismatches not explained in "
       "`data/table_diagnoses.md`:", ""]
if tbad:
    for k, r in tbad.items():
        md.append(f"- {k}: {r['comparisons'] - r['matches']} of {r['comparisons']} differ. Cells: " +
                  "; ".join(", ".join(f"{a} {b}" for a, b in m.items()) for m in r.get("mismatches", [])[:12]))
    if os.path.exists(os.path.join(HERE, "data", "table_status_notes.md")):
        md += [""] + open(os.path.join(HERE, "data", "table_status_notes.md")).read().splitlines()
else:
    md.append("None.")
md += ["", "Tool against tool or a tool against an official table, with no explanation (class d; no engine involved):", ""]
if unexpl_t:
    md += ["| Year | Status | Scenario | Line | Left | Value | Right | Value | Diff | Diagnosis |", "|---|---|---|---|---|---|---|---|---|---|"]
    md += [f"| {r['year']} | {r['status']} | {r['id']} | {r['line']} | {r['left']} | {r['left_value']} | {r['right']} | {r['right_value']} | {r['diff']} | {r['diagnosis']} |" for r in unexpl_t]
else:
    md.append("None.")
md += ["", "## 0b. What ran, per filing status", "",
       "| Year | Status | Households | Engine compared | Engine has no result for this status | Oracle inputs stale (rerun `run_oracles.py YEAR --refresh`) |",
       "|---|---|---|---|---|---|"]
for y in YEARS:
    done, missing, stale_ids = STATE[y]
    njoint = len({r["id"] for r in ROWS if r["year"] == y and r["status"] == "joint"})
    md.append(f"| {y} | joint | {njoint} | {njoint} | 0 | 0 |")
    for st in ("single", "hoh", "separate"):
        tot = len({r["id"] for r in TOOLROWS if r["year"] == y and r["status"] == st and "#" not in r["id"]} |
                  {r["id"].split("#")[0] for r in TOOLROWS if r["year"] == y and r["status"] == st})
        dn = len({r["id"].split("#")[0] for r in ROWS if r["year"] == y and r["status"] == st})
        mi = sum(1 for s in missing if STATUS_OF(s) == st); stl = sum(1 for s in stale_ids if STATUS_OF(s) == st)
        md.append(f"| {y} | {st} | {tot} | {dn} | {mi} | {stl} |")
md.append("")
# ---- section H: homes ----
md += ["## H. Homes: New York State, New York City, Yonkers, and New Jersey with a Yonkers job", "",
       "Households from `scenarios.py` `home_rows` (ids NYS-, NYC-, YK-, NJY-; letter J joint, S single, H head of household, M",
       "separate). Tools per research 21 section 6: PolicyEngine-US 2.201.4 run at the home (state, city, Yonkers), Tax-Calculator",
       "(federal), OpenTaxSolver 2025 (federal, IT-201, New York City lines). Agree = whole-dollar equality; explained = a stated cause",
       "with evidence (classes a to c); unexplained = class d.", "", "### H1. Which tool checks which line", "",
       "| Output | Checked by | Not checked, and why |", "|---|---|---|"]
md += [f"| {a} | {b} | {c_ or ''} |" for a, b, c_ in HC_.COVERAGE]
md += ["", "### H2. Agree / explained / unexplained per home, year and tool (engine comparisons)", "",
       "Explained = class B (the tool is wrong or models something else; evidence in the diagnosis). A = calculator rule wrong. C = cannot "
       "be decided from the official text read. Unexplained = no rule (class d).", "",
       "| Year | Home | Tool | Households | Comparisons | Agree | Explained (B) | Calculator wrong (A) | Undecidable (C) | Unexplained |",
       "|---|---|---|---|---|---|---|---|---|---|"]
for y in YEARS:
    for hk in ("NYS", "NYC", "YK", "NJY"):
        for tool in ("PE", "TC", "OTS", "Official table / hand"):
            rs = [r for r in HROWS if r["year"] == y and hkey(r["id"]) == hk and TOOL(r["oracle"]) == tool]
            if not rs: continue
            hh = len({r["id"].split("#")[0] for r in rs}); m = sum(r["match"] for r in rs)
            cnt = lambda k: sum(1 for r in rs if not r["match"] and r["class"] == k)
            md.append(f"| {y} | {HOMENAME[hk]} | {tool} | {hh} | {len(rs)} | {m} | {cnt('B')} | {cnt('A')} | {cnt('C')} | {cnt('d')} |")
md += ["", "### H3. Per line and oracle (engine comparisons): agree / compared, per home", "",
       "| Year | Line | Oracle | New York State | New York City | Yonkers | New Jersey, Yonkers job |", "|---|---|---|---|---|---|---|"]
agg = OrderedDict()
for r in sorted(HROWS, key=lambda r: (r["year"], r["line"], r["oracle"])):
    a = agg.setdefault((r["year"], r["line"], r["oracle"]), {}).setdefault(hkey(r["id"]), [0, 0]); a[0] += 1; a[1] += r["match"]
cell = lambda a: f"{a[1]}/{a[0]}" if a else ""
md += [f"| {y} | {ln} | {o} | {cell(h.get('NYS'))} | {cell(h.get('NYC'))} | {cell(h.get('YK'))} | {cell(h.get('NJY'))} |" for (y, ln, o), h in agg.items()]
def _cause(dg):
    import re
    s = dg.split(" (")[0] if dg.startswith("CONSEQ") else dg
    return re.sub(r"[-+]?\d[\d,]*\.?\d*", "#", s)[:160]
md += ["", "### H4. Engine differences (homes), grouped by line, tool and cause", "",
       "Every row is in `out/comparisons.csv` (columns home, diagnosis, class); numbers inside a cause are shown as #.", "",
       "| Line | Oracle | Class | Comparisons | Diff range | Example | Cause |", "|---|---|---|---|---|---|---|"]
g4 = OrderedDict()
for r in sorted((r for r in HROWS if not r["match"]), key=lambda r: (r["line"], r["oracle"], r["class"])):
    g4.setdefault((r["line"], r["oracle"], r["class"], _cause(r["diagnosis"])), []).append(r)
for (ln, o, k, cs), rs in g4.items():
    ds = [x["diff"] for x in rs if isinstance(x["diff"], (int, float))]
    md.append(f"| {ln} | {o} | {k} | {len(rs)} | {min(ds)} to {max(ds)} | {rs[0]['year']} {rs[0]['id']} | {rs[0]['diagnosis'][:300]} |")
md += ["", "### H5. Tools against each other and against the official 2025 tables (homes, no engine)", "",
       "| Year | Home | Line | Left | Right | Comparisons | Agree | Differ | Unexplained |", "|---|---|---|---|---|---|---|---|---|"]
agg = OrderedDict()
for r in sorted(HTOOL, key=lambda r: (r["year"], hkey(r["id"]), r["line"], r["left"], r["right"])):
    a = agg.setdefault((r["year"], hkey(r["id"]), r["line"], r["left"], r["right"]), [0, 0, 0]); a[0] += 1; a[1] += r["match"]
    a[2] += (not r["match"] and r["class"] == "d")
md += [f"| {y} | {hk} | {ln} | {le} | {ri} | {n} | {m} | {n - m} | {u} |" for (y, hk, ln, le, ri), (n, m, u) in agg.items()]
md += ["", "Classes of the tool differences (homes): " + ", ".join(f"{k} {v}" for k, v in sorted(Counter(r['class'] for r in HTOOL if not r['match']).items()))]
md += ["", "Tool differences (homes), grouped (every row in `out/tool_comparisons.csv`):", "",
       "| Line | Left | Right | Class | Comparisons | Example | Cause |", "|---|---|---|---|---|---|---|"]
g5 = OrderedDict()
for r in sorted((r for r in HTOOL if not r["match"]), key=lambda r: (r["line"], r["left"], r["right"], r["class"])):
    g5.setdefault((r["line"], r["left"], r["right"], r["class"], _cause(r["diagnosis"])), []).append(r)
for (ln, le, ri, k, cs), rs in g5.items():
    md.append(f"| {ln} | {le} | {ri} | {k} | {len(rs)} | {rs[0]['year']} {rs[0]['id']}: {rs[0]['left_value']} vs {rs[0]['right_value']} | {rs[0]['diagnosis'][:300]} |")
md += ["", "### H6. Comparisons left out on purpose (homes), grouped by reason", "",
       "Each is a line a tool cannot check for the stated, evidenced reason; none is counted above. Full list: `out/home_exclusions.csv`.", "",
       "| Comparison | Reason | Returns | Examples |", "|---|---|---|---|"]
grp = OrderedDict()
for y, rid, what, why in HOMEEXC:
    key_ = (what, why if "PE returns a negative" not in why else why.split(" (")[0] + " (value per return in out/home_exclusions.csv)")
    if "Yonkers wages" in why and "at most 30,000" in why: key_ = (what, "Yonkers wages at most 30,000: PE omits the Y-203 line 4 exclusion (ny_yonkers_income_tax.py comment, research 21 section 1a)")
    if "PE chose New York" in why: key_ = (what, "PE chose the New York deduction for this return alone; the New York pair rule (draft 8B) chose the other for both, and PE ignores a forced ny_itemizes")
    if "OTS chooses itemizing" in why: key_ = (what, "OTS chooses itemizing for this return alone; the separate pair rule chose otherwise; tenforty has no input to force it")
    grp.setdefault(key_, []).append(f"{y} {rid}")
md += [f"| {w} | {why} | {len(ids)} | {', '.join(ids[:4])} |" for (w, why), ids in grp.items()]
md += ["", "### H7. Pieces no outside tool checks, and the internal evidence for them", ""]
HNOTES = os.path.join(HERE, "data", "home_unchecked.md")
if os.path.exists(HNOTES): md += open(HNOTES).read().splitlines()
md.append("")
md += ["## 1. Official tables (exhaustive)", "", "| Table check | Comparisons | Exact matches | Mismatches |", "|---|---|---|---|"]
for k, r in tables.items():
    if "pending" in r: md.append(f"| {k} | pending: {r['pending']} | | |"); continue
    if "error" in r: md.append(f"| {k} | error: {r['error']} | | |"); continue
    md.append(f"| {k} | {r['comparisons']} | {r['matches']} | {r['comparisons'] - r['matches']} |")
md.append("")
TBL_DIAG = os.path.join(HERE, "data", "table_diagnoses.md")
if os.path.exists(TBL_DIAG): md += open(TBL_DIAG).read().splitlines() + [""]
md += ["## 2a. Summary per year, filing status and tool (engine comparisons)", "",
       "Households = scenarios (separate: returns) with at least one comparison from that tool. Classes: " + "; ".join(CLS.values()) + ".", "",
       "| Year | Status | Tool | Households | Comparisons | Exact | Exact % | (a) | (b) | (c) | (d) |", "|---|---|---|---|---|---|---|---|---|---|---|"]
for y in YEARS:
    for st in STATUSES:
        for tool in ("PE", "TC", "OTS", "Official table / hand"):
            rs = [r for r in ROWS if r["year"] == y and r["status"] == st and TOOL(r["oracle"]) == tool]
            if not rs: continue
            hh = len({r["id"] for r in rs}); m = sum(r["match"] for r in rs)
            c = defaultdict(int)
            for r in rs:
                if not r["match"]: c[r["class"]] += 1
            md.append(f"| {y} | {st} | {tool} | {hh} | {len(rs)} | {m} | {100 * m / len(rs):.1f} | {c['a']} | {c['b']} | {c['c']} | {c['d']} |")
md.append("")
for y in YEARS:
    md += [f"## 2. Scenario comparisons, {y}", "", "| Status | Line | Oracle | Comparisons | Exact matches | Exact % | Mismatches |", "|---|---|---|---|---|---|---|"]
    agg = OrderedDict()
    for r in ROWS:
        if r["year"] != y: continue
        k = (STATUSES.index(r["status"]), r["line"], r["oracle"]); a = agg.setdefault(k, [0, 0]); a[0] += 1; a[1] += r["match"]
    for (si, line, orc), (n, m) in sorted(agg.items()):
        md.append(f"| {STATUSES[si]} | {line} | {orc} | {n} | {m} | {100 * m / n:.0f} | {n - m} |")
    md.append("")
md += ["## 3. Every mismatch (engine comparisons)", "", "Verdict codes: ENGINE = engine wrong; ORACLE = oracle wrong; MODEL = modelling difference (the oracle ignores or",
       "differently scopes a rule); CONSEQ = follows from a mismatch already diagnosed upstream in the same scenario.", "",
       "Class: see section 2a.", "",
       "| Year | Status | Scenario | Line | Oracle | Engine | Oracle value | Diff | Class | Diagnosis |", "|---|---|---|---|---|---|---|---|---|---|"]
for r in ROWS:
    if r["match"]: continue
    md.append(f"| {r['year']} | {r['status']} | {r['id']} | {r['line']} | {r['oracle']} | {r['engine']} | {r['oracle_value']} | {r['diff']} | {r['class']} | {r['diagnosis']} |")
md.append("")
summ = defaultdict(int)
for r in ROWS:
    if r["match"]: continue
    verdict = next((w for w in ("CONSEQ", "ORACLE", "MODEL", "UNEXPLAINED", "UNDIAGNOSED") if w in r["diagnosis"]), "other")
    summ[(r["class"], verdict)] += 1
md += ["## 4. Mismatch counts by class and verdict (engine comparisons)", "", "| Class | Verdict | Count |", "|---|---|---|"]
md += [f"| {CLS[c]} | {v} | {n} |" for (c, v), n in sorted(summ.items())] + [""]
md += ["## 5. Tools against each other and against the official tables (single, head of household, separate; no engine)", "",
       "Each tool's line against the official IRS / NJ / NY table or worksheet of the status, computed on that tool's own taxable",
       "income, and each tool against the other tools on the same inputs. Separate returns are run with both returns forced to the",
       "standard deduction ([std]) and both forced to itemize ([itm]). Schedule A line 5a and NJ-COJ box 9a are engine-derived",
       "inputs; until the engine supports a status they are 0 in these runs, the same 0 for every tool.", "",
       "| Year | Status | Line | Left | Right | Comparisons | Exact | Differences | (a) | (b) | (c) | (d) |", "|---|---|---|---|---|---|---|---|---|---|---|---|"]
agg = OrderedDict()
for r in TOOLROWS:
    base_line = r["line"].split(" [")[0]
    k = (r["year"], STATUSES.index(r["status"]), base_line, r["left"], r["right"]); a = agg.setdefault(k, [0, 0, defaultdict(int)])
    a[0] += 1; a[1] += r["match"]
    if not r["match"]: a[2][r["class"]] += 1
for (y, si, line, le, ri), (n, m, c) in sorted(agg.items()):
    md.append(f"| {y} | {STATUSES[si]} | {line} | {le} | {ri} | {n} | {m} | {n - m} | {c['a']} | {c['b']} | {c['c']} | {c['d']} |")
md += ["", "### 5b. Every tool difference", "",
       "| Year | Status | Scenario | Line | Left | Value | Right | Value | Diff | Class | Diagnosis |", "|---|---|---|---|---|---|---|---|---|---|---|"]
for r in TOOLROWS:
    if r["match"]: continue
    md.append(f"| {r['year']} | {r['status']} | {r['id']} | {r['line']} | {r['left']} | {r['left_value']} | {r['right']} | {r['right_value']} | {r['diff']} | {r['class']} | {r['diagnosis']} |")
md.append("")
exc = CTX.get("excluded", [])
md += ["## 6. Comparisons left out on purpose", ""]
if exc:
    md += ["| Year | Return | Comparison | Reason |", "|---|---|---|---|"] + [f"| {y} | {rid} | {what} | {why} |" for y, rid, what, why in exc]
else:
    md.append("None in this run (the engine comparisons for the new statuses did not run, or no tool needed excluding).")
md.append("")
EXTRA = os.path.join(HERE, "data", "results_notes.md")
if os.path.exists(EXTRA): md += open(EXTRA).read().splitlines()
open(os.path.join(HERE, "results.md"), "w").write("\n".join(md) + "\n")
print(len(HROWS), "home engine comparisons;", sum(1 for r in HROWS if not r["match"]), "differ;", dict(Counter(r["class"] for r in HROWS if not r["match"])), "by class;",
      len(HTOOL), "home tool comparisons;", len(unexpl_ht), "unexplained")
print(len(ROWS), "engine comparisons;", sum(1 for r in ROWS if not r["match"]), "mismatches; by class:",
      {c: sum(n for (k, _), n in summ.items() if k == c) for c in "abcd"})
tc_ = defaultdict(int)
for r in TOOLROWS:
    if not r["match"]: tc_[r["class"]] += 1
print(len(TOOLROWS), "tool comparisons;", sum(tc_.values()), "differences; by class:", dict(tc_))
for y in YEARS: print(y, "engine rows for new statuses: compared", STATE[y][0], "| no engine result", len(STATE[y][1]), "| stale", len(STATE[y][2]))
