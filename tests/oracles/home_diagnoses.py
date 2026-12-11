"""Diagnoses for the home households (home_checks.py rows). Classes: A = the calculator's rule is wrong (draft rule, official
quote, dollar effect); B = the tool is wrong or models something else (its source or documentation quoted, or the tool's
value rebuilt from its own method); C = cannot be decided from the official text read. A consequence row (CONSEQ) takes the
class of its causes (A over C over B). Every rule below was found by working households by hand against the official form.
Returns (diagnosis, class) or None."""
import json, math, os
import status_checks as SC
import home_checks as HC

HERE = os.path.dirname(os.path.abspath(__file__))
rhu = SC.rhu
CT, IT201 = HC.CT, HC.IT201
IT216 = json.load(open(os.path.join(HERE, "..", "oracle-data", "it216-2025.json")))
_P = {}


def params(y):
    if y not in _P: _P[y] = json.load(open(os.path.join(HERE, "out", f"params_{y}.json")))
    return _P[y]


RANKH = {"B": 0, "C": 1, "A": 2, "d": 3}
CTX = {}


def pe(e):
    return HC.pick(e["ret"], "pe", e.get("fmode", "free")) or {}


def tc(e):
    return HC.pick(e["ret"], "tc", e.get("fmode", "free")) or {}


# ---- the tools' own methods, rebuilt (used only to show that a tool value comes from that method) ----
def rates_formula(ti, sched):
    """Tax from the bracket rates alone, bases summed unrounded (PE and the published rate schedules differ only in the bases)."""
    t, prev = 0.0, None
    for i, b in enumerate(sched):
        hi = sched[i + 1]["over"] if i + 1 < len(sched) else float("inf")
        if ti > b["over"]: t += b["rate"] * (min(ti, hi) - b["over"])
    return t


def sched_published(ti, sched):
    s = [b for b in sched if ti > b["over"]]
    b = s[-1] if s else sched[0]
    return b["base"] + b["rate"] * (ti - b["over"])


def ny_official(ti, agi, st, y):
    """IT-201 line 39 by the IT-201-I method with this year's numbers: table (published-base schedule at the $50 band midpoint,
    $25 bands below 5,000... checked against the 2025 table by check_tables.js), schedule, or worksheets."""
    if y == 2025:
        return HC.ny_base_2025(ti, agi, st)
    return None


def nyc_formula(ti, st, y):
    return rates_formula(ti, params(y)["nyc"]["byStatus"][st]["schedule"])


def fed_formula(ti, st, y):
    if st == "joint":
        t = 0.0; br = HC.FED_J[y]
        for i, (lo, r) in enumerate(br):
            hi = br[i + 1][0] if i + 1 < len(br) else float("inf")
            if ti > lo: t += r * (min(ti, hi) - lo)
        return t
    return SC.fed_formula(ti, st, y)


def fed_qdcgt_formula(ti, q, st, y):
    if st != "joint": return SC.qdcgt(ti, q["2"], q["3"], st, y, formula=True)
    z, f = HC.QD_J[y]
    l4 = q["2"] + q["3"]; l5 = max(0, ti - l4); l7 = min(ti, z); l8 = min(l5, l7); l9 = l7 - l8; l10 = min(ti, l4)
    l12 = l10 - l9; l14 = min(ti, f); l16 = max(0, l14 - (l5 + l9)); l17 = min(l12, l16)
    return rhu(min(.15 * l17 + .20 * (l10 - (l9 + l17)) + fed_formula(l5, st, y), fed_formula(ti, st, y)))


def ots_nyc_hh(own_agi, st, exemptions):
    """OTS IT-201 line 48 (tenforty otslib/ots_2024_NY_IT201.cpp lines 1617-1637: 'if (L[19] < 15000.0) L[48] = 30.0 * Exemptions')."""
    if st == "single":
        return 15 if own_agi < 10000 else 10 if own_agi < 12500 else 0
    per = [(15000, 30), (17500, 25), (20000, 15), (22500, 10)] if st in ("joint", "hoh") else [(15000, 15), (17500, 13), (20000, 8), (22500, 5)]
    for edge, amt in per:
        if own_agi < edge: return amt * exemptions
    return 0


TABLE_A = ("[B] ORACLE: known bug 1 (file 06), same cause as on the New Jersey households: {t} computes this tax by the rate formula on "
           "the exact income ({f:,.2f} here) instead of the official table row or the published whole-dollar schedule bases; the "
           "engine equals the official {what} (hand row of this return)")
PE_NY_METHOD = ("[B] ORACLE: PE computes IT-201 line 39 from the rates with unrounded bases on the exact taxable income "
                "(ny_main_income_tax {main:,.2f} = rates formula {rf:,.2f}){sup}; IT-201-I 2025 requires the New York State Tax Table "
                "below 65,000 and the published whole-dollar bases in the rate schedule and worksheets (research 18 section 3). "
                "{conf}")
PE_WS1 = (" and adds a fixed recapture ({sup:,.2f} = first worksheet recapture base {rb} x {frac:.4f}) in the first tax computation "
          "worksheet, where the published worksheet phases in the flat {flat:.2%} rate on line 3 minus the schedule tax on line 4 "
          "(PE 2.201.4 ny_supplemental_tax; same cause as the 2026 rows of the filing-status round, PE_NY_WS1)")
PE_NYC_METHOD = ("[B] ORACLE: PE computes IT-201 line 47a from the city rates on the exact taxable income ({pe:,.2f} = rates formula "
                 "{rf:,.2f}); IT-201-I 2025 line 47a requires the New York City Tax Table below 65,000 and the published bases above "
                 "it. {conf}")
CENTS = ("[B] ORACLE: rounding. PE keeps cents ({raw:,.2f}) on a line the official form enters in whole dollars; IT-201-I 'enter whole "
         "dollar amounts only. This includes amounts on any credit forms, schedules, or other forms' (research 18 S2){extra}")
ESCC_HALF = ("[B] ORACLE: rounding. IT-213 line 8 (the phase-out, {l8raw:,.2f}) is a line on a submitted credit form, so it is a whole "
             "dollar ({l8}); PE keeps the cents and gives {pe:,.2f}. Research 18 section 5 worked example: 'L8 = 214.50 -> 215 (whole "
             "dollars)'; IT-201-I: 'This includes amounts on any credit forms' (research 18 S2)")
CARE_DEC = ("[B] ORACLE: PE computes the IT-216 line 13 decimal from the Tax Law 606(c) formula at the exact New York AGI ({ped:.5f} = "
            "PE credit / line 12; ny_cdcc_rate.py: 'percentage = A% + (greater of: $B or ($C - NY AGI)) / $D'); IT-216-I 2025 line 13 is "
            "a printed table of $200 bands with three-decimal values (tests/oracle-data/it216-2025.json gives {off} at New York AGI "
            "{agi:,}). The return follows the table; the engine uses it and check_tables.js verifies it on every row edge")
NYC_CARE_EDGE = ("[B] ORACLE: PE computes the New York City care credit percentage from the Administrative Code formula at the exact "
                 "income (nyc_cdcc_applicable_percentage.py: 75% phased out linearly from 25,000 to 30,000; {ped:.4f} at {agi:,}); "
                 "IT-216-I 2025 p.7 prints a table of $200 rows ('over / but not over'), {off:.3f} for this row (tests/oracle-data/"
                 "nyc-yonkers-credit-tables-2025.json). The return follows the table; the engine equals it at every row edge "
                 "(check_tables.js section 6e). Line 4 (share for children under 4) and the state credit are the same in both")
OTS_SCHOOL_INCOME = ("[B] ORACLE: OpenTaxSolver 2025 tests only line 47 for line 69a (tenforty 2025.14 sdist, otslib/ots_amalgamation.cpp "
                     "namespace taxsolve_NY_IT201_2025, line 104341: 'if (L[47] > 500000) {{ L69a = 0.0; }}', then the rate formula on "
                     "L[47]); it never tests income. IT-201-I 2025 line 69a (research 19): 'or your income (see below) is more than "
                     "$500,000, you do not qualify to claim this credit. Go to line 70.' and 'Income ... means your federal adjusted gross "
                     "income from Form IT-201, line 19, minus distributions from an individual retirement account'. Here federal AGI is "
                     "{agi:,} and line 47 {ti:,}, so the credit is 0; OTS gives the line 47 formula {ots:,.2f} (city tax {eff:,} too low "
                     "in OTS). The engine gives 0, as do PE ({pe}) and the hand line 69a")
OTS_SCHOOL_EDGE = ("[B] ORACLE: OpenTaxSolver tests 'if (L[19] < 250000)' for the fixed school credit (otslib/ots_2024_NY_IT201.cpp line "
                   "1702); IT-201-I 2025 line 69 allows it at income 'of $250,000 or less' (research 19), so at exactly 250,000 OTS drops "
                   "it; the engine equals the hand line 69")
OTS_NYC_HH = ("[B] ORACLE: OpenTaxSolver's line 48 ({ots}) is its own method (otslib/ots_2024_NY_IT201.cpp lines 1617-1637: 'L[19] < "
              "edge' tests on this return's own federal AGI, '{amt} * Exemptions'); IT-201-I 2025 tables 4 to 6 are 'over / but not over' "
              "rows with printed per-size amounts, and table 6 (separate) uses both spouses' AGI. The engine equals tables 4 to 6 at "
              "every row edge (check_tables.js section 6b)")
OTS_NY_HH = ("[B] ORACLE: OpenTaxSolver household credit ({ots}) is its own method (otslib/ots_2024_NY_IT201.cpp lines 1541-1571: "
             "'L[19] < edge' tests and a per-person step{sep}); IT-201-I 2025 tables 1 to 3 are 'over / but not over' rows. The engine "
             "equals the official table here (hand row of this return)")
OTS_NY_MID = ("[B] ORACLE: known bug 3 (file 06), same cause as on the New Jersey households: OTS applies table-style rounding (the tax at "
              "the $50 band midpoint {mid:,}) above 65,000 where IT-201-I 2025 uses the rate schedule or worksheet on the exact taxable "
              "income; the engine equals the official computation (hand row of this return)")
OTS_NY_TENTH = ("[B] ORACLE: OpenTaxSolver keeps IT-201 line 39 to one decimal ({one:,.1f}; the worksheet gives {ex:,.4f}) and half-up "
                "rounding of the tenth goes the other way; IT-201-I 'Entering whole dollar amounts' drops amounts under 50 cents (same "
                "cause as research 24 row 7); the engine equals the official worksheet (hand row of this return)")
EIC_TABLE = ("[B] ORACLE: computes the federal EIC by formula on the exact income; the IRS EIC Table (band midpoint) is what "
             "Worksheet A requires. PE and TC give the same value, and the engine matches every official EIC Table cell "
             "(check_tables.js section 1)")
NIIT_SPEC = ("[B] MODEL: Form 8960 line 9b. The engine deducts the allocated state and local income tax (spec: niitStateTaxAllocation "
             "= prorate, I8960 line 9b; at a New York home the New York, city and Yonkers taxes); PE and TC put 0 on line 9b (same cause "
             "as on the New Jersey households)")
TC_EXACT = ("[B] ORACLE: TC runs with its default exact=0, so the childcare credit rate steps down continuously (calcfunctions.py "
            "DependentCare: steps = steps_fractional unless exact == 1); Form 2441 line 8 drops 1 point per $2,000 'or fraction thereof'. "
            "PE equals the engine")
TC_FSA = "[B] MODEL: TC has no dependent care benefit (FSA) input, so it skips Form 2441 Part III; PE equals the engine"
TC_MFS_CARE = ("[B] ORACLE: Tax-Calculator has no IRC 21(e)(2) rule (a married person filing separately gets no care credit unless "
               "considered unmarried; calcfunctions.py F2441 reads MARS only for the phase-down table). PE and the draft give 0")
TC_MFS_SALT = ("[B] ORACLE: Tax-Calculator's separate SALT cap takes the 30% reduction from the halved cap (calcfunctions.py 'salt_cap = "
               "max(0., salt_cap - salt_excess_agi * ID_AllTaxes_c_po_rate)'); IRC 164(b)(6)(B) halves the limitation after the reduction "
               "(draft section 6). Same cause as research 24 / the filing-status round")
OTS_MFS_SALT = ("[B] ORACLE: OpenTaxSolver gives a separate filer Schedule A line 5e = min(line 5d, half the cap) with no income phase-down "
                "(same cause as the filing-status round, OTS_MFS_SALT)")
TC_ZERO = ("[B] ORACLE: Tax-Calculator zeroes the Schedule A lines when the itemized and standard runs give the same tax and that tax is "
           "0 (calculator.py _calc_one_year: 'tied = ... std_taxes > 0.'; then c18300 = 0 when not itemizing); same cause as TC_ZERO_AGI in "
           "the filing-status round. Taxable income is 0 either way")
PE_SALT_AGI = ("[B] MODEL: PE caps the SALT deduction at AGI (salt_deduction.py, simulation option, same cause as the filing-status round); "
               "Schedule A line 5e has no such cap")
TC_CTC_EXACT = ("[B] ORACLE: TC runs with exact=0, so the Schedule 8812 phase-out uses the exact excess AGI instead of rounding it up to "
                "the next $1,000 (calcfunctions.py ChildDepTaxCredit); PE rounds up as the form does (line 9) and equals the engine")
NY26_FLOOR = ("[C] MODEL: 2026 New York gifts. The engine puts the full cash gifts on IT-196 line 16 (decision 2026-12-09, Tax Law 615(a)); "
              "PE 2.201.4 takes them after the federal 0.5% floor (ny_itemized_deductions_max: 'New York follows current federal rules'). "
              "No 2026 IT-196 is published, so neither reading is confirmed (same as the filing-status round, NY26_FLOOR)")
PE_UPRATE = ("[C] MODEL: 2026 IT-196 line 40 threshold. PE 2.201.4 uprates the 2025 Table 1 amount by inflation; the engine keeps the "
             "published 2025 amount because no 2026 IT-196-I is published (draft [OPEN 10]); same as PE_UPRATE in the filing-status round")
PEWI = ("[B] MODEL: NJ Worksheet I. With the NJ-COJ credit claimed, the engine runs NJ-1040-I Worksheet I (deduction or $50 credit); "
        "PE picks the deduction without the NJ-COJ credit (same cause as on the New Jersey households, PEWI)")
OTS_NJ_TABLE = ("[B] ORACLE: OTS computes the NJ table from the rate formula at the band midpoint (ots_2024_NJ_1040.cpp TaxRateFunction, "
                "'k = (income - 0.000001) / x'){why}; the engine equals the official NJ Tax Table (same cause as on the New Jersey households)")
NJ_THR_OTS = ("[B] ORACLE: NJ gross income {g:,} is at the no-tax threshold ({thr:,}); N.J.S.A. 54A:2-4 and NJ-1040-I: no tax when gross "
              "income is at or below it (spec section 9). OpenTaxSolver charges the table tax at exactly the threshold")
PE_CENTS_TOTAL = "[B] MODEL: rounding. The engine adds whole-dollar form lines; PE adds unrounded cents ({raw:,.2f})"
YK_CAP_FLOAT = ("[B] ORACLE: rounding. PE's Yonkers surcharge is 16.75% of PE's unrounded New York tax ({base:,.2f} gives {pe:,.2f}); the "
                "IT-201 Yonkers worksheet takes 16.75% of the whole-dollar lines (line 46 minus the credits, {m:,}), which gives {eng:,}")
PE_NJ_TABLE = ("[B] ORACLE: known bug 1 (file 06): PE computes the NJ tax by formula on the exact income instead of the NJ Tax Table row "
               "(below 100,000); the engine equals the table (same cause as on the New Jersey households)")
PE_NJ_MED = ("[B] MODEL: PE gives a NJ medical expense deduction ({med:,.0f}) for the pre-tax health premiums over 2% of NJ gross income; "
             "medical deductions are outside the spec scope (same cause as on the New Jersey households, MED)")


SAVERS = ("[B] MODEL: PE gives the saver's credit (Form 8880, {sv:,.2f}) on the retirement deferrals, a credit outside the spec scope "
          "(TC takes it only as an input, left at 0). Schedule 8812 Credit Limit Worksheet A line 2 subtracts it from the tax, so PE moves "
          "that amount from the non-refundable to the refundable child tax credit and lowers its total tax by it (PE regular tax minus "
          "ctc_tax_liability_after_preceding_credits minus the care credit = {sv:,.2f})")


def _savers(e, p):
    """PE's non-CTC, non-care nonrefundable credit before the child tax credit (the saver's credit here: no other such credit in scope)."""
    rt, lia, cc = SC.g(p, "regular_tax_before_credits"), SC.g(p, "ctc_tax_liability_after_preceding_credits"), SC.g(p, "capped_cdcc") or 0
    amt = SC.g(p, "alternative_minimum_tax") or 0
    if rt is None or lia is None: return 0
    sv = rt + amt - cc - lia
    has_def = any((q.get("k401") or 0) > 0 or (q.get("hsa") or 0) > 0 for q in e["ret"]["people"])
    return round(sv, 2) if sv > 0.5 and has_def else 0


def _o(idx, r, line, orc=None):
    return idx.get((r["year"], r["id"], line, orc or r["oracle"]))


def _known(o):
    return o is not None and not o["match"] and o.get("class") in ("A", "B", "C")


def _worst(rows):
    return max((o["class"] for o in rows), key=lambda k: RANKH[k]) if rows else "B"


def _conseq(r, idx, comps, scale=1.0, slack=1, label="", bound=False):
    """A derived line: every differing component of the same tool is diagnosed and the difference is within scale x the
    components' summed difference plus slack (whole-dollar rounding)."""
    rows = [o for ln, sg in comps for o in [_o(idx, r, ln)] if o is not None and not o["match"]]
    if not rows or not all(_known(o) for o in rows): return None
    exp = sum(sg * o["diff"] for ln, sg in comps for o in [_o(idx, r, ln)] if o is not None and not o["match"])
    if abs(r["diff"] - scale * exp) <= slack + 0.5 or ((bound or scale != 1.0) and abs(r["diff"]) <= abs(scale * exp) + slack):
        cls = _worst(rows)
        return (f"CONSEQ{label}: the same tool's lines it is built from differ ({', '.join(o['line'] for o in rows)}; "
                f"{'; '.join(o['diagnosis'][:90] for o in rows[:2])}) [{cls}]", cls)
    return None


def diagnose_home(r, idx, second=False):
    y, rid, line, orc, d = r["year"], r["id"], r["line"], r["oracle"], r["diff"]
    e = CTX.get((y, rid))
    if e is None: return None
    v, det, inp, st = e["values"], e["detail"], e["input"], e["status"]
    p, t = pe(e), tc(e)
    tool = "PE" if orc.startswith("PE") else "TC" if orc.startswith("TC") else "OTS" if orc.startswith("OTS") else None
    off = lambda ln, pref: next((o for k, o in idx.items() if k[:3] == (y, rid, ln) and k[3].startswith(pref)), None)
    raw = r.get("oracle_raw")
    # ---------------- federal
    if line == "fed_regular_tax" and tool in ("PE", "TC", "OTS"):
        c = _conseq(r, idx, [("fed_taxable_income", 1)], scale=0.37, slack=1)
        if c: return c
        ti = v["fed_taxable_income"]; q = (det.get("federal") or {}).get("qdcgt")
        ok = off("fed_regular_tax", "Official")
        tti = SC.g(p, "taxable_income") if tool == "PE" else SC.g(t, "c04800") if tool == "TC" else None
        if ok and ok["match"] and (tti is None or abs(tti - ti) < 0.5):
            f = fed_qdcgt_formula(ti, q, st, y) if q else fed_formula(ti, st, y)
            if f is not None and r["oracle_value"] == rhu(f):
                return TABLE_A.format(t=tool, f=f, what="IRS Tax Table / Qualified Dividends worksheet"), "B"
        if tti is not None and abs(d) <= 1 and abs(tti - round(tti)) > 0.004:
            return f"[B] MODEL: rounding. {tool} keeps taxable income in cents ({tti:,.2f}); line 15 is whole dollars", "B"
    if line in ("fed_ctc_nonrefundable", "fed_actc", "fed_care_credit") and tool in ("PE", "TC"):
        if line == "fed_care_credit" and tool == "TC":
            if st == "separate" and v["fed_care_credit"] == 0 and d < 0: return TC_MFS_CARE, "B"
            if inp["dcfsa"]["amount"] > 0: return TC_FSA, "B"
            po = _o(idx, r, "fed_care_credit", "PE")
            if d < 0 and (po is None or po["match"]): return TC_EXACT, "B"
        if line == "fed_ctc_nonrefundable" and tool == "TC" and d < 0 and abs(d) <= 50:
            po = _o(idx, r, line, "PE")
            if po is None or po["match"]: return TC_CTC_EXACT, "B"
        comps = [("fed_regular_tax", 1), ("fed_amt", 1)] if line == "fed_care_credit" else \
                [("fed_regular_tax", 1), ("fed_amt", 1), ("fed_care_credit", -1)] if line == "fed_ctc_nonrefundable" else \
                [("fed_ctc_nonrefundable", -1)]
        c = _conseq(r, idx, comps, scale=1.0, slack=1, label=" (tax-liability limit)", bound=line != "fed_actc")
        if c: return c
        if line == "fed_actc":
            c = _conseq(r, idx, [("fed_regular_tax", -1), ("fed_care_credit", 1)], scale=1.0, slack=1, label=" (Schedule 8812 limit)", bound=True)
            if c: return c
        if isinstance(raw, float) and abs(d) == 1 and abs(abs(raw - math.floor(raw)) - 0.5) < 1e-6:
            return CENTS.format(raw=raw, extra=" (Form 2441 / Schedule 8812)"), "B"
        sv = _savers(e, p)
        if tool == "PE" and sv and line in ("fed_ctc_nonrefundable", "fed_actc"):
            rt = _o(idx, r, "fed_regular_tax")
            rtd = rt["diff"] if rt is not None and not rt["match"] else 0
            want = (sv + rtd) if line == "fed_ctc_nonrefundable" else -(sv + rtd)
            if abs(d - want) <= 1.5 or (line == "fed_actc" and abs(d) <= abs(want) + 1):
                return SAVERS.format(sv=sv), "B"
    if line == "fed_eitc" and tool in ("PE", "TC") and 0 < abs(d) <= 12:
        other = _o(idx, r, "fed_eitc", "TC" if tool == "PE" else "PE")
        if other is not None and other["oracle_value"] == r["oracle_value"]: return EIC_TABLE, "B"
    if line == "fed_niit" and tool in ("PE", "TC") and d < 0:
        sa = (det.get("federal") or {}).get("form8960") or {}
        if v.get("fed_itemizes") or sa: return NIIT_SPEC, "B"
    if line in ("fed_salt_deduction", "fed_itemized_total", "fed_taxable_income") and st == "separate":
        l5e = v.get("fed_salt_deduction")
        if tool == "TC": return (TC_MFS_SALT if line != "fed_taxable_income" else "CONSEQ: " + TC_MFS_SALT), "B"
        if tool == "OTS": return (OTS_MFS_SALT if line != "fed_taxable_income" else "CONSEQ: " + OTS_MFS_SALT), "B"
    if line in ("fed_itemized_total", "fed_taxable_income") and tool == "TC" and v.get("fed_itemizes") and r["oracle_value"] == 0 \
            and SC.g(t, "c04800") == 0 and v["fed_taxable_income"] == 0:
        return TC_ZERO, "B"
    if line in ("fed_salt_deduction", "fed_itemized_total", "fed_taxable_income") and tool == "PE" and v.get("fed_itemizes"):
        agi = SC.g(p, "adjusted_gross_income")
        if agi is not None and SC.g(p, "salt_deduction") is not None and rhu(p["salt_deduction"]) <= rhu(agi) < v["fed_salt_deduction"]:
            return PE_SALT_AGI, "B"
    if line in ("fed_itemized_total", "fed_taxable_income", "fed_amt") and tool in ("PE", "TC") and y == 2026 and abs(d) <= 12:
        lim = (((det.get("federal") or {}).get("scheduleA") or {}).get("limitation") or {})
        if lim:
            return ("[C] MODEL: 2026 itemized limitation. The engine uses the IRS draft worksheet rate 5.4% (spec: Federal rules); PE and TC "
                    "use the statutory 2/37 (IRC 68 as amended by P.L. 119-21 sec 70111); same as Y5_4 on the New Jersey households"), "C"
        if line == "fed_amt" and abs(d) <= 1: return CENTS.format(raw=raw if isinstance(raw, float) else 0.0, extra=" (Form 6251)"), "B"
    if line == "fed_total_tax" and tool in ("PE", "TC"):
        comps = [("fed_regular_tax", 1), ("fed_amt", 1), ("fed_ctc_nonrefundable", -1), ("fed_care_credit", -1),
                 ("fed_niit", 1), ("fed_addl_medicare", 1), ("fed_actc", -1), ("fed_eitc", -1)]
        c = _conseq(r, idx, comps, slack=2)
        if c: return c
        if second and abs(d) <= 1 and not any(_o(idx, r, ln) is not None and not _o(idx, r, ln)["match"] for ln, _ in comps):
            return PE_CENTS_TOTAL.format(raw=raw if isinstance(raw, float) else 0.0), "B"
        sv = _savers(e, p)
        if tool == "PE" and sv:
            rows_ = [o for ln, sg in comps for o in [_o(idx, r, ln)] if o is not None and not o["match"]]
            exp = sum(sg * o["diff"] for ln, sg in comps for o in [_o(idx, r, ln)] if o is not None and not o["match"])
            if all(_known(o) for o in rows_) and abs(d - exp - sv) <= 2:
                return "CONSEQ: " + SAVERS.format(sv=sv) + f"; with the other component differences ({exp:+})", "B"
    if line == "sched_a_line5a": return None
    # ---------------- New Jersey (NJ home with a Yonkers job)
    if line == "nj_tax_before_credits" and tool:
        c = _conseq(r, idx, [("nj_taxable_income", 1)], scale=0.11, slack=1)
        if c: return c
        x = v["nj_taxable_income"]; offv = SC.nj_tax(x, st, y)
        g_ = v.get("nj_gross_income", 0); thr = 10000 if st in ("single", "separate") else 20000
        if tool == "OTS" and g_ <= thr and v["nj_tax_before_credits"] == 0: return NJ_THR_OTS.format(g=g_, thr=thr), "B"
        if tool == "PE" and g_ <= thr and v["nj_tax_before_credits"] == 0:
            return ("[B] MODEL: NJ no-tax threshold. PE's nj_main_income_tax is the table amount before the N.J.S.A. 54A:2-4 rule, which PE "
                    "applies later in nj_income_tax_before_refundable_credits (same as NJ_THR_PE on the New Jersey households)"), "B"
        if offv is not None and v["nj_tax_before_credits"] == rhu(offv):
            if tool == "OTS" and 0 < x < 100000 and r["oracle_value"] == SC.ots_nj_table(x, st):
                why = f"; at an exact $50 multiple (taxable {x:,}) it takes the band below" if x % 50 == 0 else ""
                return OTS_NJ_TABLE.format(why=why), "B"
            if tool == "PE" and x < 100000 and abs(d) <= 2: return PE_NJ_TABLE, "B"
    if line in ("nj_taxable_income", "nj_property_deduction", "nj_property_credit") and tool == "PE":
        if v.get("nj_coj_credit", 0) > 0 and v.get("nj_property_deduction", 0) + v.get("nj_property_credit", 0) >= 0 \
                and (SC.g(p, "nj_property_tax_deduction") or 0) != v.get("nj_property_deduction", 0):
            return (PEWI if line != "nj_taxable_income" else "CONSEQ: " + PEWI), "B"
        prem = sum(q.get("health", 0) + q.get("fsa", 0) for q in e["ret"]["people"])
        med = max(0, prem - 0.02 * (SC.g(p, "nj_agi") or 0))
        if line == "nj_taxable_income" and med and abs(d - med) <= 1: return PE_NJ_MED.format(med=med), "B"
    if line in ("nj_eitc", "nj_care_credit") and tool == "PE":
        c = _conseq(r, idx, [("fed_eitc" if line == "nj_eitc" else "fed_care_credit", 1)], scale=0.5, slack=1)
        if c: return c
    if tool == "OTS" and isinstance(raw, float) and abs(d) == 1 and abs(raw * 10 - round(raw * 10)) < 1e-6 and abs(raw - round(raw)) > 0.04:
        return (f"[B] ORACLE: rounding. OpenTaxSolver carries this line to one decimal ({raw:,.1f}) and rounds that half up; the form drops "
                "amounts under 50 cents of the unrounded value (IT-201-I 'Entering whole dollar amounts'); same cause as OTS_NY_TENTH"), "B"
    # ---------------- New York State lines
    if line == "ny_deduction" and tool == "PE":
        if y == 2026 and v.get("ny_itemizes") and inp.get("donations", 0) > 0 and 0 < d <= round(0.005 * v["fed_agi"]) + 1:
            return NY26_FLOOR, "C"
        if y == 2026 and v.get("ny_itemizes") and v["fed_agi"] > HC.IT196_TH[st]: return PE_UPRATE, "C"
        if isinstance(raw, float) and abs(d) == 1 and abs(raw - round(raw)) > 0.004 and v.get("ny_itemizes"):
            return CENTS.format(raw=raw, extra=" (IT-196 lines 41, 42 and 46)"), "B"
    if line in ("ny_taxable_income", "nyc_taxable_income") and tool == "PE":
        c = _conseq(r, idx, [("ny_deduction", -1)], slack=1) or _conseq(r, idx, [("fed_agi", 1)], slack=1)
        if c: return c
        if line == "nyc_taxable_income":
            c = _conseq(r, idx, [("ny_taxable_income", 1)], slack=0)
            if c: return c
    if line == "ny_tax_before_credits" and tool in ("PE", "OTS"):
        c = _conseq(r, idx, [("ny_taxable_income", 1)], scale=0.11, slack=1)
        if c: return c
        ti, agi = v["ny_taxable_income"], v.get("ny_federal_agi") or v["fed_agi"]
        offrow = off("ny_tax_before_credits", "Official")
        eng_ok = offrow["match"] if offrow else None
        if tool == "PE":
            pr = p if orc == "PE" else (HC.pick(e["ret"], "pe_nyres", "free") or {})
            main, sup, pti = SC.g(pr, "ny_main_income_tax"), SC.g(pr, "ny_supplemental_tax") or 0, SC.g(pr, "ny_taxable_income")
            if main is not None and pti is not None and abs(pti - ti) < 0.5:
                P = params(y)["ny"]["byStatus"][st]
                rf = rates_formula(pti, P["schedule"])
                if abs(main - rf) < 0.06:
                    s = ""
                    w = P["ws1"]; frac = round(min(1, max(0, (agi - w["start"]) / (w["stop"] - w["start"]))), 4)
                    rb1 = P["wsHigh"][0]["rb"]
                    if sup and agi > w["start"] and ti <= w["tiMax"] and abs(sup - rb1 * frac) < 0.05:
                        s = PE_WS1.format(sup=sup, rb=rb1, frac=frac, flat=w["flatRate"])
                    elif sup and abs(d) > 2:
                        s = None
                    if s is not None:
                        if y == 2025 and orc == "PE":
                            if eng_ok: return PE_NY_METHOD.format(main=main, rf=rf, sup=s, conf="The engine equals the official computation (hand row of this return)"), "B"
                        elif y == 2025:
                            if v["ny_tax_before_credits"] == HC.ny_base_2025(ti, agi, st):
                                return PE_NY_METHOD.format(main=main, rf=rf, sup=s, conf="The engine equals the official computation on this resident-basis line (hand check)"), "B"
                        else:
                            return PE_NY_METHOD.format(main=main, rf=rf, sup=s, conf="No 2026 table is published; the engine builds the 2026 table "
                                                       "by the 2025 table's own rule, which check_tables.js shows equals every 2025 row"), "B"
        if tool == "OTS" and eng_ok:
            ony = (e["ret"].get("ots") or {}).get("ny") or {}
            ol39 = SC.g(ony, "L39")
            if ti >= 65000 and agi <= 107650:
                mid = (ti // 50) * 50 + 25
                P = params(y)["ny"]["byStatus"][st]
                if r["oracle_value"] == rhu(sched_published(mid, P["schedule"])): return OTS_NY_MID.format(mid=mid), "B"
            if ol39 is not None and abs(ol39 * 10 - round(ol39 * 10)) < 1e-6 and abs(d) == 1:
                return OTS_NY_TENTH.format(one=ol39, ex=ol39, off=v["ny_tax_before_credits"]), "B"
    if line == "ny_household_credit":
        if tool == "PE":
            c = _conseq(r, idx, [("ny_tax_before_credits", 1)], slack=0, label=" (credit capped at line 39)")
            if c: return c
        if tool == "OTS":
            offrow = off("ny_household_credit", "Official")
            ony = (e["ret"].get("ots") or {}).get("ny") or {}
            own = rhu(SC.g(ony, "L19") or 0)
            size = (1 if st in ("single", "hoh", "separate") else 2) + len(e["ret"]["deps"])
            if st == "separate":
                if r["oracle_value"] == min(rhu(SC.ots_hh_credit(own, "separate", size)), rhu(SC.g(ony, "L39") or 0)):
                    return OTS_NY_HH.format(ots=r["oracle_value"], sep="; a separate return uses its own federal AGI and own household size"), "B"
            elif offrow is not None and offrow["match"] and r["oracle_value"] == min(rhu(SC.ots_hh_credit(own, st, size)), rhu(SC.g(ony, "L39") or 0)):
                return OTS_NY_HH.format(ots=r["oracle_value"], sep=""), "B"
    if line == "ny_escc" and tool == "PE":
        it = (det.get("it201") or {}).get("it213") or {}
        if it and isinstance(raw, float) and abs(raw - math.floor(raw) - 0.5) < 1e-6 and abs(d) == 1:
            l8raw = it.get("7", 0) * params(y)["ny"]["escc"]["rate"]
            return ESCC_HALF.format(l8raw=l8raw, l8=it.get("8"), pe=raw), "B"
    if line == "ny_care_credit" and tool == "PE":
        care = ((det.get("it201") or {}).get("care") or {}).get("it216") or {}
        if y == 2025 and care.get("12") and isinstance(raw, float):
            ped = raw / care["12"]; nyagi = care.get("9") or v["fed_agi"]
            row = next((q for q in IT216["limitation_table"] if (q["over"] is None or nyagi > q["over"]) and (q["not_over"] is None or nyagi <= q["not_over"])), None)
            if row and abs(float(row["decimal"]) - care.get("13", 0)) < 1e-9 and abs(ped - float(row["decimal"])) <= 0.0135:
                return CARE_DEC.format(ped=ped, off=row["decimal"], agi=nyagi), "B"
        c = _conseq(r, idx, [("fed_care_credit", 1)], scale=1.1, slack=1)
        if c: return c
    if line == "ny_eitc" and tool == "PE":
        c = _conseq(r, idx, [("fed_eitc", 0.3), ("ny_household_credit", -1)], slack=1, bound=True, label=" (IT-215 line 12 = 30% of the federal EIC, line 15 = household credit)")
        if c: return c
        if isinstance(raw, float) and abs(d) <= 1 and abs(raw - round(raw)) > 0.004: return CENTS.format(raw=raw, extra=" (IT-215)"), "B"
    if line == "ny_tax" and tool == "PE":
        comps = [("ny_tax_before_credits", 1), ("ny_household_credit", -1), ("ny_escc", -1), ("ny_care_credit", -1), ("ny_eitc", -1)]
        c = _conseq(r, idx, comps, slack=2)
        if c: return c
        if second and abs(d) <= 2 and not any(_o(idx, r, ln) is not None and not _o(idx, r, ln)["match"] for ln, _ in comps):
            return PE_CENTS_TOTAL.format(raw=raw if isinstance(raw, float) else 0.0), "B"
    # ---------------- New York City
    if line == "nyc_tax_before_credits" and tool in ("PE", "OTS"):
        c = _conseq(r, idx, [("nyc_taxable_income", 1)], scale=0.04, slack=1)
        if c: return c
        ti = v["nyc_taxable_income"]
        if tool == "PE":
            pti = SC.g(p, "nyc_taxable_income"); pv = SC.g(p, "nyc_income_tax_before_credits")
            if pti is not None and abs(pti - ti) < 0.5 and pv is not None:
                rf = nyc_formula(pti, st, y)
                if abs(pv - rf) < 0.06:
                    offrow = off("nyc_tax_before_credits", "Official")
                    if y == 2025 and offrow and offrow["match"]:
                        return PE_NYC_METHOD.format(pe=pv, rf=rf, conf="The engine equals the official table / schedule (hand row of this return)"), "B"
                    if y == 2026:
                        return PE_NYC_METHOD.format(pe=pv, rf=rf, conf="No 2026 city table is published; the engine builds it by the 2025 table's "
                                                    "rule, which check_tables.js shows equals all 1,302 rows x 3 columns of the 2025 table"), "B"
    if line == "nyc_household_credit":
        if tool == "PE":
            c = _conseq(r, idx, [("nyc_tax_before_credits", 1)], slack=0, label=" (credit capped at line 47a)")
            if c: return c
        if tool == "OTS":
            ony = (e["ret"].get("ots") or {}).get("ny") or {}
            own = rhu(SC.g(ony, "L19") or 0); ex = (1 if st in ("single", "hoh", "separate") else 2) + len(e["ret"]["deps"])
            ov = ots_nyc_hh(own, st, ex)
            if r["oracle_value"] == min(ov, rhu(SC.g(ony, "L47a") or 0)):
                amt = {"single": 15, "joint": 30, "hoh": 30, "separate": 15}[st]
                return OTS_NYC_HH.format(ots=r["oracle_value"], amt=f"{amt}.0"), "B"
    if line == "nyc_base_tax":
        c = _conseq(r, idx, [("nyc_tax_before_credits", 1), ("nyc_household_credit", -1)], slack=1)
        if c: return c
    if line == "nyc_school_credit":
        agi = v["fed_agi"]
        lim = CT["nyc_school_rate_reduction"]["taxable_not_over"]
        if tool == "OTS" and agi > lim and v["nyc_taxable_income"] <= lim and v["nyc_school_credit"] == 0 and d < 0:
            rr = CT["nyc_school_rate_reduction"][st]; ti = v["nyc_taxable_income"]
            f = ti * rr["low_rate"] if ti <= rr["t1"] else rr["base"] + (ti - rr["t1"]) * rr["high_rate"]
            if isinstance(raw, (int, float)) and abs(raw - f) < 0.01:
                pr = off("nyc_school_credit", "PE")
                return OTS_SCHOOL_INCOME.format(agi=agi, ti=ti, ots=raw, eff=rhu(f), pe=pr["oracle_value"] if pr else "did not run"), "B"
        if tool == "OTS" and agi == 250000 and d > 0: return OTS_SCHOOL_EDGE, "B"
        if tool == "PE" and isinstance(raw, float) and abs(d) <= 2:
            c = _conseq(r, idx, [("nyc_taxable_income", 1)], scale=0.0023, slack=1)
            if c: return c
            if abs(raw - round(raw)) > 0.004: return CENTS.format(raw=raw, extra=" (line 69a)"), "B"
    if line == "nyc_eitc" and tool == "PE":
        c = _conseq(r, idx, [("fed_eitc", 1)], scale=0.3, slack=1)
        if c: return c
        if isinstance(raw, float) and abs(d) <= 1 and abs(raw - round(raw)) > 0.004: return CENTS.format(raw=raw, extra=" (IT-215 lines 17 to 27)"), "B"
    if line == "nyc_care_credit" and tool == "PE":
        w2 = (det.get("nyc") or {}).get("worksheet2") or {}
        nyagi = v.get("ny_federal_agi") or v["fed_agi"]
        offd = next(q[2] for q in CT["nyc_care_limitation_table"] if (q[0] is None or nyagi > q[0]) and (q[1] is None or nyagi <= q[1]))
        ped = 0.75 * (1 - min(max(nyagi - 25000, 0), 5000) / 5000)
        pny = SC.g(p, "ny_cdcc")
        if w2 and pny is not None and abs(w2.get("6", -1) - offd) < 1e-9 and abs(raw - pny * w2.get("4", 0) * ped) < 0.6:
            if abs(ped - offd) > 1e-9:
                return NYC_CARE_EDGE.format(agi=nyagi, ped=ped, off=offd), "B"
            return CENTS.format(raw=raw, extra=" (NYC care credit Worksheet 2)"), "B"
    if line == "nyc_elimination_credit" and tool == "PE":
        it = (det.get("nyc") or {}).get("it270") or {}
        c = _conseq(r, idx, [("nyc_tax_before_credits", 1), ("nyc_household_credit", -1), ("nyc_care_credit", -1), ("nyc_eitc", -1)],
                    scale=it.get("5", 1) or 1, slack=1)
        if c: return c
        if it and isinstance(raw, float) and abs(d) <= 1:
            return CENTS.format(raw=raw, extra=f" (IT-270 lines 6 to 10 are whole dollars; line 11 = round({it.get('10')} x {it.get('5')}))"), "B"
    if line == "nyc_tax" and tool == "PE":
        comps = [("nyc_tax_before_credits", 1), ("nyc_household_credit", -1), ("nyc_school_credit", -1), ("nyc_eitc", -1),
                 ("nyc_care_credit", -1), ("nyc_elimination_credit", -1)]
        c = _conseq(r, idx, comps, slack=2)
        if c: return c
        if second and abs(d) <= 2 and not any(_o(idx, r, ln) is not None and not _o(idx, r, ln)["match"] for ln, _ in comps):
            return PE_CENTS_TOTAL.format(raw=raw if isinstance(raw, float) else 0.0), "B"
    # ---------------- Yonkers
    if line == "yonkers_surcharge" and tool == "PE":
        comps = [("ny_tax_before_credits", 1), ("ny_household_credit", -1), ("ny_escc", -1), ("ny_care_credit", -1), ("ny_eitc", -1)]
        c = _conseq(r, idx, comps, scale=0.1675, slack=1)
        if c: return c
        L = (det.get("it201") or {}).get("lines") or {}
        m = v.get("ny_tax_before_credits", 0) - v.get("ny_household_credit", 0) - v.get("ny_resident_credit", 0) - v.get("ny_escc", 0) - v.get("ny_care_credit", 0) - v.get("ny_eitc", 0)
        pny = SC.g(p, "ny_income_tax")
        if pny is not None and v["yonkers_surcharge"] == rhu(max(0, m) * 0.1675) and abs(raw - pny * 0.1675) < 0.02 and abs(d) <= 1:
            return YK_CAP_FLOAT.format(base=pny, pe=raw, m=m, eng=v["yonkers_surcharge"]), "B"
    return None


def diagnose_home_tool(r, idx):
    """Home tool rows (no engine): tool against the official 2025 tables, tool against tool."""
    L, R, y, rid = r["left"], r["right"], r["year"], r["id"]
    ctx = SC.TCTX.get((y, rid)) or {}
    if R.startswith("Official NYS") and L == "PE":
        p = HC.pick(ctx, "pe", "std") or {}
        st = r["status"]
        P = params(y)["ny"]["byStatus"][st]
        main, pti = SC.g(p, "ny_main_income_tax"), SC.g(p, "ny_taxable_income")
        if main is not None and pti is not None and abs(main - rates_formula(pti, P["schedule"])) < 0.06:
            sup = SC.g(p, "ny_supplemental_tax") or 0
            agi = SC.g(p, "ny_agi") or 0; w = P["ws1"]; frac = round(min(1, max(0, (agi - w["start"]) / 50000)), 4)
            if not sup or abs(sup - P["wsHigh"][0]["rb"] * frac) < 0.05 or abs(r["diff"]) <= 2:
                return PE_NY_METHOD.format(main=main, rf=rates_formula(pti, P["schedule"]), sup="" if not sup else
                                           PE_WS1.format(sup=sup, rb=P["wsHigh"][0]["rb"], frac=frac, flat=w["flatRate"]), conf=""), "B"
    if R.startswith("Official NYC") and L == "PE":
        p = HC.pick(ctx, "pe", "std") or {}
        pti, pv = SC.g(p, "nyc_taxable_income"), SC.g(p, "nyc_income_tax_before_credits")
        if pti is not None and pv is not None and abs(pv - nyc_formula(pti, r["status"], y)) < 0.06:
            return PE_NYC_METHOD.format(pe=pv, rf=nyc_formula(pti, r["status"], y), conf=""), "B"
    if R.startswith("Official NYS") and L.startswith("OTS"):
        x = r.get("income"); st = r["status"]
        ony = (ctx.get("ots") or {}).get("ny") or {}
        agi = SC.g(ony, "L19") or 0
        if x is not None and x >= 65000 and agi <= 107650:
            mid = (x // 50) * 50 + 25
            if r["left_value"] == rhu(sched_published(mid, params(y)["ny"]["byStatus"][st]["schedule"])): return OTS_NY_MID.format(mid=mid), "B"
        l39 = SC.g(ony, "L39")
        if l39 is not None and abs(r["diff"]) == 1 and abs(l39 * 10 - round(l39 * 10)) < 1e-6:
            return OTS_NY_TENTH.format(one=l39, ex=l39, off=r["right_value"]), "B"
    if R.startswith("Official IT-201-I lines 69") and L == "PE":
        agi = SC.g(HC.pick(ctx, "pe", "std") or {}, "adjusted_gross_income") or 0
        if abs(r["diff"]) <= 2: return CENTS.format(raw=float(r["left_value"]), extra=" (line 69a)"), "B"
    if not R.startswith("Official"):
        a = next((o for k, o in idx.items() if k[:3] == (y, rid, r["line"]) and k[3] == L and k[4].startswith("Official")), None)
        b = next((o for k, o in idx.items() if k[:3] == (y, rid, r["line"]) and k[3] == R and k[4].startswith("Official")), None)
        bads = [o for o in (a, b) if o is not None and not o["match"]]
        if bads and all(o.get("class") in ("A", "B", "C") for o in bads):
            return "CONSEQ: " + "; ".join(f"{o['left']} vs official: {o['diagnosis'][:120]}" for o in bads), _worst(bads)
    return None
