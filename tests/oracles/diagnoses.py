"""Diagnosis of every mismatch. Each rule was established by inspecting the scenario and the official text cited in it;
a mismatch no rule explains is reported as UNDIAGNOSED. Codes: ENGINE, ORACLE, MODEL, CONSEQ (see results.md)."""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
_E = {}


def eng(year, sid):
    if year not in _E:
        _E[year] = {r["id"]: r for r in json.load(open(os.path.join(HERE, "out", f"engine_{year}.json")))}
        for s in json.load(open(os.path.join(HERE, "out", f"scenarios_{year}.json"))):
            _E[year][s["id"]]["input"] = s["input"]
    return _E[year][sid]


K1 = ("ORACLE: known bug 1 (file 06): computes tax by formula instead of the official table; the engine equals the "
      "official table row in this scenario")
NJTAB = ("ENGINE: NJ Tax Table rows 70,000-80,000 (MFJ) equal round(midpoint x 3.5% - 1,155); the engine applies the rate "
         "schedule's 1,154.50 subtraction, so 100 of those 200 rows come out $1 high (see section 1)")
Y5_4 = ("MODEL: 2026 itemized limitation. Engine uses the IRS draft worksheet rate 5.4% (Sched A line 18 worksheet, spec: Federal rules); "
        "PE and TC use the statutory 2/37 (IRC 68 as amended by P.L. 119-21 sec 70111)")
ELECT = ("MODEL: PE and TC elect to itemize below the standard deduction because AMT makes it cheaper (allowed by Schedule A "
         "line 18 election); the spec (Federal rules, Standard vs itemized) itemizes only when itemized > standard")
FSA = ("MODEL: forfeited dependent care FSA (no child under 13). Engine treats it as forfeited, not income (spec: Validation and "
       "clamps, check 11); PE counts the whole $5,000 as benefits received and taxes it on Form 2441 line 26")
NIIT = ("MODEL: Form 8960 line 9b. Engine deducts the allocated state income tax (SPEC option niitStateTaxAllocation=prorate, "
        "I8960 line 9b); PE and TC put 0 on line 9b")
PEWI = ("MODEL: NJ Worksheet I. With the NJ-COJ credit claimed the property tax deduction saves < $50, so NJ-1040-I "
        "Worksheet I gives the $50 credit; PE picks the deduction without COJ. OTS (which runs Worksheet I) agrees with the engine in 2025")
MED = ("MODEL: PE gives a NJ medical expense deduction for the pre-tax health premiums (over 2% of NJ gross income); "
       "medical deductions are out of the SPEC scope")
NY_IT196 = ("ORACLE: PE omits IT-196 line 41 Worksheet 2 (FAGI > $408,850 MFJ: only the line-3 share of the line 40 reduction "
            "is removed from the subtracted income taxes, IT-196-I 2025 p.19); the engine follows the worksheet")
OTS_IT196 = ("ORACLE (new): OTS applies the IT-196 line 40 limitation at FAGI $400,000 using a threshold of $338,850 "
             "(35,000 - 3% x 61,150 = 33,165.50 on line 40); IT-196-I 2025 Table 1 says the worksheet applies only above $408,850 MFJ")
OTS_NOCMP = "MODEL: input limitation. tenforty cannot pass IT-196 line 41, so the OTS NY run is not comparable for itemizers with FAGI > $408,850"
IT196_TH = {2025: 408850, 2026: 408850}   # IT-196-I 2025 p.18 (2026 unpublished: engine keeps 2025)
NJLOW = ("[d] UNEXPLAINED / possible calculator error: NJ gross income (line 29) is at or below the $20,000 MFJ filing "
         "threshold. PE zeroes the tax there (nj_income_tax_before_refundable_credits.py, citing N.J.S.A. 54A:2-4: 'no tax "
         "on filers with gross income at or below the filing threshold') and OTS NJ-1040 also puts 0 on line 43 for line 29 "
         "below $20,000; the engine still charges the Tax Table amount on line 43")
PE_ROWEDGE = ("ORACLE: PE takes the next NJ CTC row at an exact row edge (same cause as the $80,000 case in the previous "
              "round); NJ-1040-I line 65: 'Over $30,000 Not over $40,000 ... Over $40,000 Not over $50,000 ...'")
TC_EXACT = ("[new b] ORACLE: TC runs with its default exact=0, so the 2026 childcare credit rate steps down continuously "
            "(calcfunctions.py DependentCare: steps = steps_fractional unless exact == 1); IRC 21(a)(2)(B) and the 2026 Form "
            "2441 table drop 1 point per $4,000 'or fraction thereof' (AGI 155,000: 35 - 2 = 33%). PE equals the engine")
PE_NY_CENTS = ("ORACLE: known bug (file 06): PE computes NY tax from the unrounded rate formula (no table below $65k, no "
               "whole-dollar schedule bases); difference <= $2")


def diagnose(r, row):
    y, sid, line, orc, d = r["year"], r["id"], r["line"], r["oracle"], r["diff"]
    e = eng(y, sid); v = e["values"]; inp = e["input"]; det = e["detail"]
    other = lambda ln, o: row.get((y, sid, ln, o))
    ti = v["fed_taxable_income"]
    if sid == "S64" and orc.startswith("PE"): return FSA
    if line in ("fed_total_tax", "nj_total_tax"): return None   # second pass (diagnose_totals)
    if v["nj_gross_income"] <= 20000 and line in ("nj_tax_before_credits",) and orc.startswith("OTS") and d > 0: return NJLOW
    if line == "fed_care_credit" and orc == "TC" and y == 2026 and v["fed_agi"] > 150000 and inp["dcfsa"]["amount"] == 0:
        p = other("fed_care_credit", "PE")
        if p and p["match"]: return TC_EXACT
    if line in ("fed_ctc_nonrefundable", "fed_actc") and orc == "TC" and inp["dcfsa"]["amount"] > 0:
        c = other("fed_care_credit", "TC")
        if c and not c["match"]: return "CONSEQ: TC care credit differs (no FSA input), which moves the Schedule 8812 tax-liability limit"
    if sid == "S71" and y == 2026 and line in ("fed_regular_tax", "fed_taxable_income", "fed_itemizes", "fed_std_deduction", "fed_amt"):
        return ELECT if line in ("fed_itemizes", "fed_std_deduction", "fed_taxable_income") else "CONSEQ: " + ELECT
    # ---------------- federal
    if line in ("fed_taxable_income", "fed_itemized_total") and orc in ("PE", "TC") and y == 2026:
        if v["fed_agi"] > 768700 and v["fed_itemizes"]: return Y5_4
        if sid == "S66" and abs(d) == 1:
            return ("MODEL: rounding. 0.5% charity floor = 1,382.50; the engine rounds the Schedule A gift line to 7,618 "
                    "(spec: Federal rules, Schedule A gifts: the donation line is rounded to whole dollars first); the oracles keep 7,617.50")
    if line == "fed_regular_tax" and orc in ("PE", "TC"):
        o = other("fed_taxable_income", orc)
        if o and not o["match"]: return "CONSEQ: taxable income differs (see fed_taxable_income for this scenario)"
        q = det["federal"].get("qdcgt")
        ordinary = q["5"] if q else ti
        off = other("fed_regular_tax", "Official IRS Tax Table") or other("fed_regular_tax", "Official QDCGT worksheet + IRS Tax Table (hand)")
        if ordinary < 100000 and abs(d) <= 6 and off and off["match"]: return K1
    if line in ("fed_ctc_nonrefundable", "fed_actc") and orc in ("PE", "TC") and abs(d) <= 6:
        o = other("fed_regular_tax", orc)
        if o and not o["match"] and ti < 100000:
            return "CONSEQ: oracle's regular tax is $3 low (known bug 1), which moves the tax-liability limit on Schedule 8812"
    if line == "fed_ctc_nonrefundable" and orc == "TC" and sid == "S20":
        return ("ORACLE: TC reduces the CTC by 5% of the raw $50 excess (2.50); Schedule 8812 line 10 rounds the excess up "
                "to the next $1,000 (reduction $50). PE agrees with the engine. (Cause: TC's default exact=0, calcfunctions.py CTC branch)")
    if line == "fed_eitc" and orc in ("PE", "TC") and 0 < abs(d) <= 12:
        return ("ORACLE: computes EIC by formula on the exact income; the IRS EIC Table (band midpoint) is what Worksheet A "
                "requires, and the engine matches every official EIC Table cell (section 1)")
    if line == "fed_care_credit" and orc == "TC" and inp["dcfsa"]["amount"] > 0:
        return "MODEL: TC has no dependent care benefit (FSA) input, so it skips Form 2441 Part III line 31; PE agrees with the engine"
    if line == "fed_niit" and orc in ("PE", "TC") and d < 0 and v["fed_itemizes"]: return NIIT
    if line == "fed_amt" and sid == "S47" and y == 2026:
        if orc == "TC": return "CONSEQ: TC taxable income is $16 higher (2/37 vs 5.4% itemized limitation); AMT within $1"
        return ("ORACLE: PE's AMT (4,393) disagrees with TC (8,962), which matches the engine to $1; the engine's Form 6251 Part III "
                "(26/28% on 744,403 + 20% on 600,000 = 323,543 less regular tax 314,580) checks by hand")
    if line == "ss_a+ss_b" and orc == "TC" and abs(d) <= 1:
        return "MODEL: rounding. Engine reports each spouse's W-2 social security tax in whole dollars; TC sums unrounded cents"
    # ---------------- New Jersey
    if line == "nj_tax_before_credits":
        off = other("nj_tax_before_credits", "Official NJ table / rate schedule")
        if orc.startswith("Official"): return NJTAB if 70000 <= v["nj_taxable_income"] < 80000 else None
        if orc == "PE":
            o = other("nj_taxable_income", "PE")
            if o and not o["match"]: return "CONSEQ: PE NJ taxable income differs (see nj_taxable_income)"
            if v["nj_taxable_income"] < 100000 and abs(d) <= 2:
                return K1 if off and off["match"] else K1.replace("the engine equals the official table row in this scenario",
                                                                    "here the engine is also $1 off the table (ENGINE row above)")
        if orc.startswith("OTS"):
            if 70000 <= v["nj_taxable_income"] < 80000 and off and off["match"]:
                return ("ORACLE (new): OTS computes NJ table rows 70,000-80,000 from the rate schedule's 1,154.50 subtraction "
                        "(ots_2024_NJ_1040.cpp TaxRateFunction), $1 above the official NJ Tax Table, which equals the engine")
            if v["nj_taxable_income"] % 50 == 0 and v["nj_taxable_income"] < 100000 and 0 < d <= 3:
                s = ("ORACLE: known bug 2 (file 06): OTS takes the NJ Tax Table row below at exact $50 multiples (taxable "
                     f"{v['nj_taxable_income']})")
                return s if off and off["match"] else s + "; the engine is also $1 high here (ENGINE row above)"
    if line == "nj_coj_credit":
        if orc.startswith("Hand"):
            if 70000 <= det["nj"]["lines"]["39"] - v["nj_property_deduction"] < 80000: return "CONSEQ: " + NJTAB
        if orc.startswith("OTS"):
            o = other("nj_tax_before_credits", "OTS NJ-1040")
            if o and not o["match"]: return "CONSEQ: OTS NJ tax (line 7 of NJ-COJ) is off by its table bug (known bug 2)"
            h = other("nj_coj_credit", "Hand NJ-COJ (official NJ table, 7-decimal ratio)")
            if abs(d) <= 1 and h and h["match"]:
                return ("ORACLE (rounding): OTS keeps line 3 unrounded and line 7 in cents (ots_2024_NJ_1040.cpp lines 497, 507); "
                        "NJ-1040-I says line 3 to seven decimals and whole-dollar lines, and the hand NJ-COJ with that rounding equals the engine")
    if line == "nj_taxable_income" and orc == "PE":
        if v["nj_property_deduction"] == 0 and inp["propertyTax"] > 0 and v["nj_coj_credit"] > 0: return PEWI
        if any(s["healthPremiums"] for s in inp["spouses"]): return MED
    if line in ("nj_property_deduction", "nj_property_credit") and orc == "PE" and v["nj_coj_credit"] > 0: return PEWI
    if line == "nj_eitc" and orc == "PE" and abs(d) <= 5:
        return "CONSEQ: NJ EITC = 40% of the federal EIC, where PE uses the EIC formula instead of the EIC Table"
    if line == "nj_ctc" and orc == "PE" and v["nj_taxable_income"] in (30000, 40000, 50000, 60000) and d > 0: return PE_ROWEDGE
    if line == "nj_ctc" and orc == "PE" and v["nj_taxable_income"] == 80000:
        return ('ORACLE (new): PE gives 0 at NJ taxable income exactly $80,000; NJ-1040-I 2025 line 65: "If your taxable income '
                'is $80,000 or less ... Over $60,000 Not over $80,000 $200"')
    # ---------------- New York
    if line in ("ny_deduction", "ny_taxable_income", "ny_tax_before_credits") and v["ny_itemizes"]:
        if orc.startswith("PE") and v["fed_agi"] > IT196_TH[y]:
            return NY_IT196 if line == "ny_deduction" else "CONSEQ: " + NY_IT196
        if orc.startswith("OTS"):
            if v["fed_agi"] > IT196_TH[y]: return OTS_NOCMP
            if 338850 < v["fed_agi"] <= IT196_TH[y]: return OTS_IT196 if line == "ny_deduction" else "CONSEQ: " + OTS_IT196
    if line == "ny_tax_before_credits":
        if orc.startswith("PE") and sid == "S22a":
            return ("ORACLE (new): PE uses worksheet 3 at NY taxable income exactly $323,200; IT-203-I 2025 worksheet 2 covers "
                    "taxable income 'more than $161,550 but not more than $323,200'" + (" (OTS and the hand worksheet agree with the engine)" if y == 2025 else ""))
        if orc.startswith("PE") and abs(d) <= 2:
            if y == 2025: return PE_NY_CENTS + "; the official table / worksheet (hand) equals the engine"
            return PE_NY_CENTS + "; 2026 has no official NY table or worksheet yet, so not independently confirmed"
        if orc.startswith("OTS") and abs(d) <= 1 and v["ny_federal_agi"] <= 107650 and v["ny_taxable_income"] >= 65000:
            return ("ORACLE: known bug 3 (file 06): OTS applies table-style rounding in the rate-schedule zone (NY AGI <= 107,650, "
                    "taxable >= 65,000); the IT-203-I rate schedule (hand) equals the engine")
    if line == "ny_taxable_income" and orc.startswith("PE") and y == 2026 and sid == "S69" and abs(d) == 1:
        return "MODEL: rounding. 2026 NY gifts use the federal 0.5% floor amount, which the engine rounds to whole dollars; PE keeps cents"
    if line.startswith("ny_household_credit") and orc.startswith("PE") and abs(d) <= 2:
        o = other("ny_tax_before_credits", orc)
        if o and not o["match"]: return "CONSEQ: the household credit is limited to the NY tax, where PE's NY tax is off by its unrounded formula (known bug)"
    if line.startswith("ny_eitc") and abs(d) <= 4:
        return "CONSEQ: NY EITC = 30% of the federal EIC, where PE uses the EIC formula instead of the EIC Table"
    if line.startswith("ny_care_credit") and orc.startswith("PE"):
        return ("ORACLE (new): PE takes the next IT-216 line 13 row at an exact row edge (NY AGI 50,000 / 65,000 / 150,000); "
                "IT-216-I 2025 rows are 'over / but not over' and the engine matches every official row edge (section 1)")
    return None


FED_PARTS = [("fed_regular_tax", 1), ("fed_amt", 1), ("fed_ctc_nonrefundable", -1), ("fed_care_credit", -1),
             ("fed_niit", 1), ("fed_addl_medicare", 1), ("fed_actc", -1), ("fed_eitc", -1)]
NJ_PARTS = [("nj_tax_before_credits", 1), ("nj_property_credit", -1), ("nj_ctc", -1), ("nj_eitc", -1), ("nj_care_credit", -1)]
RANK = {"a": 0, "c": 1, "b": 2, "d": 3}
TAG = {"a": "", "b": " [new b]", "c": " [new c]", "d": " [d]"}


def diagnose_total(r, idx):
    """Total lines: explained only if the component mismatches of the same tool add up to the total difference ($2 rounding)."""
    y, sid, line, orc, d = r["year"], r["id"], r["line"], r["oracle"], r["diff"]
    parts = FED_PARTS if line == "fed_total_tax" else NJ_PARTS
    exp, causes, worst = 0, [], "a"
    for ln, sg in parts:
        o = idx.get((y, sid, ln, orc))
        if o and not o["match"]:
            exp += sg * o["diff"]; causes.append(ln); k = klass(o["diagnosis"]) or "a"
            if RANK[k] > RANK[worst]: worst = k
    v = eng(y, sid)["values"]
    if line == "nj_total_tax" and v["nj_gross_income"] <= 20000 and abs(d - exp - v["nj_tax_before_credits"]) <= 2:
        return "CONSEQ of " + ", ".join(causes + ["the NJ low-income rule"]) + ". " + NJLOW
    if causes and abs(d - exp) <= 2:
        return f"CONSEQ: the same tool's component lines differ ({', '.join(causes)}; sum {exp}){TAG[worst]}"
    if not causes and abs(d) <= 1:
        return "[new c] MODEL: rounding. The engine adds whole-dollar form lines (spec: General rounding rules); the tool adds unrounded cents"
    if line == "nj_total_tax":
        o = idx.get((y, sid, "nj_taxable_income", orc))
        if o and not o["match"] and o["diagnosis"]: return "CONSEQ: NJ taxable income differs: " + o["diagnosis"]
    return None


def klass(diag):
    """(a) cause already diagnosed in the previous round's results.md; (b) / (c) rules added in the second (HSA) round carry
    a "[new b]" (tool limitation or bug) or "[new c]" (documented SPEC choice) tag; (d) nothing explains it."""
    if not diag: return ""
    if diag == "UNDIAGNOSED" or "[d]" in diag: return "d"
    if "[new b]" in diag: return "b"
    if "[new c]" in diag: return "c"
    return "a"


def diagnose_all(rows):
    idx = {(r["year"], r["id"], r["line"], r["oracle"]): r for r in rows}
    for r in rows:
        if r["match"]: r["diagnosis"] = ""; r["class"] = ""; continue
        r["diagnosis"] = diagnose(r, idx) or "UNDIAGNOSED"
        r["class"] = klass(r["diagnosis"])
    for r in rows:   # totals after their components
        if r["match"] or r["line"] not in ("fed_total_tax", "nj_total_tax"): continue
        r["diagnosis"] = diagnose_total(r, idx) or "UNDIAGNOSED"
        r["class"] = klass(r["diagnosis"])
