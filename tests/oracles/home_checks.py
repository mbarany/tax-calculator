"""Checks for the home households (docs/spec-new-york-residents-draft.md): New York State outside the two cities (NYS-*),
New York City (NYC-*), Yonkers (YK-*), and New Jersey homes with a Yonkers job (NJY-*). Used by compare.py.

Engine rows: one return of the engine against a tool, an official table or a hand line from the official form. Every line a
tool can check is listed in COVERAGE (which tool checks which output key, and which no tool checks). A comparison that a
tool cannot make for a stated reason is not counted; it goes to the "left out on purpose" list with the reason and evidence.
Tool rows: tool against tool and tool against the official 2025 New York State / New York City Tax Tables (IT-201 filers,
tests/oracle-data/ny-it201-tables-2025.json) on that tool's own taxable income, with no engine involved."""
import glob, json, math, os
import status_checks as SC

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
TABLES = SC.TABLES
IT201 = json.load(open(os.path.join(HERE, "..", "oracle-data", "ny-it201-tables-2025.json")))
CT = json.load(open(os.path.join(HERE, "..", "oracle-data", "nyc-yonkers-credit-tables-2025.json")))
rhu, g, lookup = SC.rhu, SC.g, SC.lookup
HOME_OF = {"NYS": "NY", "NYC": "NYC", "YK": "Yonkers", "NJY": "NJ"}
IT196_TH = {"joint": 408850, "single": 340700, "hoh": 374800, "separate": 204400}   # IT-196-I 2025 p.18 Table 1 (research 18 S5)

# Which tool checks which output key (research 21 section 5 and the runs here). "none" = no outside tool.
COVERAGE = [
    ("fed_* (AGI, deductions, taxable income, regular tax, AMT, credits, NIIT, Additional Medicare, total)", "PE, TC (2025, 2026); OTS (2025: AGI, taxable income, line 16, AMT, SALT, itemized)", "Schedule A line 5a holds New York City, Yonkers and NJ-1040NR tax: an engine input to every tool"),
    ("ny_deduction, ny_exemptions, ny_taxable_income, ny_tax_before_credits (IT-201 lines 34, 36, 38, 39)", "PE (2025, 2026); OTS (2025); official NYS Tax Table (2025, hand worksheets above it)", ""),
    ("ny_household_credit (IT-201 line 40)", "PE (2025, 2026); OTS (2025, own-AGI and row-edge faults); official tables 1 to 3 (2025)", ""),
    ("ny_escc (IT-201 line 63, Empire State child credit)", "PE ny_ctc (2025, 2026)", "OTS: input line"),
    ("ny_care_credit (IT-201 line 64 state part; 2025 IT-216, 2026 Tax Law 606(c-2))", "PE ny_cdcc (2025, 2026)", "OTS: input line"),
    ("ny_eitc (IT-201 line 65)", "PE ny_eitc, only on a return without an NJ-1040NR", "IT-215 line 15 reads IT-112-R line 30, which no tool has"),
    ("ny_tax (IT-201 line 46 less refundable credits)", "PE ny_income_tax (plus the out-of-scope PE credits added back), only without an NJ-1040NR", "with a New Jersey job: IT-112-R, no tool"),
    ("ny_resident_credit, ny_income_taxed_by_nj (IT-112-R)", "none", "PE has no resident credit variable; OTS line 41 is an input (research 21 section 1a, 2a)"),
    ("nj_* at a New York home (NJ-1040NR lines 29A, 29B, 38 to 49)", "none", "PE and OTS have no NJ-1040NR (research 21 section 5)"),
    ("nyc_taxable_income, nyc_tax_before_credits, nyc_household_credit, nyc_base_tax (lines 47, 47a, 48, 54)", "PE (2025, 2026); OTS (2025, NYC_Resident through the private _evaluate_form_typed); official NYC Tax Table and tables 4 to 6 (2025)", ""),
    ("nyc_school_credit (lines 69 + 69a)", "PE (2025, 2026); OTS (2025)", ""),
    ("nyc_eitc (line 70)", "PE (2025, 2026)", "OTS: line commented out in the OpenTaxSolver source (research 21 section 2a)"),
    ("nyc_care_credit (line 64 city part, IT-216 line 24)", "PE (2025, 2026)", "OTS: not computed"),
    ("nyc_elimination_credit (line 70a, IT-270)", "PE (2025, 2026)", "OTS: not computed"),
    ("nyc_tax", "PE nyc_income_tax (2025, 2026)", ""),
    ("yonkers_surcharge (IT-201 line 55)", "PE ny_yonkers_income_tax, only where PE's state tax after credits is 0 or more and the return has no NJ-1040NR", "PE goes negative when refundable credits exceed the tax (research 21 H5); IT-112-R lowers line 46 (no tool)"),
    ("Y-203 line 6, New York State or City home, Yonkers wages over 30,000", "PE ny_yonkers_income_tax (nonresident part)", "PE omits the Y-203 line 4 exclusion (code comment quoted in research 21 section 1a), so wages of 30,000 or less are not compared"),
    ("yonkers_earnings_tax after the cap (Y-203 'Limitation on tax')", "none", "PE has no cap; OTS line 56 is an input"),
    ("Y-203 line 6, New Jersey home", "PE ny_yonkers_income_tax in a New York resident-basis run (same 0.5% of Yonkers wages; wages over 30,000)", "PE gives 0 for a New Jersey household (defined_for = StateCode.NY); the cap reads the 8E.3 resident basis (no tool)"),
    ("nj_coj_credit with Yonkers tax (two NJ-COJ schedules)", "none", "OTS takes box 9a as an input and has one schedule; PE has no NJ-COJ"),
    ("nj_* NJ-1040 lines other than NJ-COJ, New Jersey home with a Yonkers job", "PE (2025, 2026), OTS (2025)", ""),
]


def load(y):
    rows = {}
    for p in sorted(glob.glob(os.path.join(OUT, f"homes_{y}*.json"))):
        if "_partial" in p: continue
        for r in json.load(open(p)): rows[r["id"]] = r
    return rows


def pick(r, tool, mode):
    d = r.get(tool) or {}
    if not d: return None
    return d.get(mode) or d.get("free") or next(iter(d.values()))


def fed_tbl(st, y):
    return TABLES.get(f"irs{y}") if st == "joint" else SC.fed_table(st, y)


FED_J = {2025: [(0, .10), (23850, .12), (96950, .22), (206700, .24), (394600, .32), (501050, .35), (751600, .37)],
         2026: [(0, .10), (24800, .12), (100800, .22), (211400, .24), (403550, .32), (512450, .35), (768700, .37)]}
QD_J = {2025: (96700, 600050), 2026: (98900, 613700)}


def qdcgt(ti, qd, gain, st, y):
    if st != "joint": return SC.qdcgt(ti, qd, gain, st, y)
    z, f = QD_J[y]
    def tax(x):
        if x < 100000: return lookup(TABLES[f"irs{y}"], x)
        t = 0.0; br = FED_J[y]
        for i, (lo, r) in enumerate(br):
            hi = br[i + 1][0] if i + 1 < len(br) else float("inf")
            if x > lo: t += r * (min(x, hi) - lo)
        return t
    l4 = qd + gain; l5 = max(0, ti - l4); l7 = min(ti, z); l8 = min(l5, l7); l9 = l7 - l8; l10 = min(ti, l4)
    l12 = l10 - l9; l14 = min(ti, f); l16 = max(0, l14 - (l5 + l9)); l17 = min(l12, l16)
    return rhu(min(.15 * l17 + .20 * (l10 - (l9 + l17)) + tax(l5), tax(ti)))


# ---- official 2025 New York State and City computations (IT-201-I 2025) ----
NY_S_J = [(0, 0, .04), (17150, 686, .045), (23600, 976, .0525), (27900, 1202, .055), (161550, 8553, .06), (323200, 18252, .0685),
          (2155350, 143754, .0965), (5000000, 418263, .103), (25000000, 2478263, .109)]
NY_WS_J = [(161550, 333, 807), (323200, 1140, 2747), (2155350, 3887, 60350), (5000000, 64237, 32500)]
COLI = {"single": 2, "separate": 2, "joint": 3, "hoh": 4}


def ny_base_2025(ti, agi, st):
    """IT-201 line 39, 2025: the IT-201 tax table below 65,000 (AGI at most 107,650), the rate schedule, or the tax computation
    worksheets (IT-201-I 2025 pp.38-41; same constants as IT-203-I, research 18 section 3)."""
    if ti is None or agi is None: return None
    if st != "joint":
        if agi <= 107650 and ti < 65000: return lookup([[r[0], r[1], r[COLI[st]]] for r in IT201["nys"]], ti)
        return SC.ny2025_base(ti, agi, st)
    if agi <= 107650:
        if ti < 65000: return lookup([[r[0], r[1], r[3]] for r in IT201["nys"]], ti)
        lo, base, r = [s for s in NY_S_J if ti > s[0]][-1]; return rhu(base + r * (ti - lo))
    if agi > 25000000: return rhu(ti * .109)
    sched = lambda x: (lambda s: s[1] + s[2] * (x - s[0]))([s for s in NY_S_J if x > s[0]][-1] if x > 0 else NY_S_J[0])
    if ti <= 161550:
        flat = ti * .055
        if agi >= 157650: return rhu(flat)
        s = sched(ti); return rhu(s + (flat - s) * round((agi - 107650) / 50000, 4))
    lo, rb, ib = [w for w in NY_WS_J if ti > w[0]][-1]
    return rhu(sched(ti) + rb + ib * round(min(agi - lo, 50000) / 50000, 4))


NYC_SCHED = {"single": [(0, 0, .03078), (12000, 369, .03762), (25000, 858, .03819), (50000, 1813, .03876)],
             "joint": [(0, 0, .03078), (21600, 665, .03762), (45000, 1545, .03819), (90000, 3264, .03876)],
             "hoh": [(0, 0, .03078), (14400, 443, .03762), (30000, 1030, .03819), (60000, 2176, .03876)]}
NYC_SCHED["separate"] = NYC_SCHED["single"]


def nyc_tax_2025(ti, st):
    """IT-201 line 47a, 2025: New York City Tax Table below 65,000, else the city rate schedule (IT-201-I 2025 p.40)."""
    if ti is None: return None
    if ti < 65000: return lookup([[r[0], r[1], r[COLI[st]]] for r in IT201["nyc"]], max(0, ti))
    lo, base, r = [s for s in NYC_SCHED[st] if ti > s[0]][-1]
    return rhu(base + r * (ti - lo))


def nyc_school(ti, agi, st):
    rr = CT["nyc_school_rate_reduction"][st]
    fixed = CT["nyc_school_fixed"][st] if agi <= CT["nyc_school_fixed"]["agi_not_over"] else 0
    # line 69a: 'or your income (see below) is more than $500,000, you do not qualify'; income = federal AGI minus IRA distributions
    if ti > CT["nyc_school_rate_reduction"]["taxable_not_over"] or agi > CT["nyc_school_rate_reduction"]["income_not_over"]: return fixed
    return fixed + (rhu(ti * rr["low_rate"]) if ti <= rr["t1"] else rhu(rr["base"] + (ti - rr["t1"]) * rr["high_rate"]))


def y203_line6(w):
    ex = next(r["exclusion"] for r in CT["yonkers_y203_exclusion_12_months"] if w > r["over"] and (r["not_over"] is None or w <= r["not_over"])) if w > 0 else 0
    return rhu(max(0, w - ex) * CT["yonkers_y203_rate"])


def eng_ret(en, st, i):
    if not en or "error" in en: return None
    if st == "separate":
        try: return en["returns"][i]["values"], en["detail"]["returns"][i]
        except (KeyError, IndexError, TypeError): return None
    return en["values"], en["detail"]


def pe_ny_equiv(p):
    """PE's ny_income_tax with the PE refundable credits that are outside the calculator's scope added back (IT-214 real
    property tax credit, the 606(d)(8) supplemental EIC payment, the college tuition credit; parameters/gov/states/ny/tax/
    income/credits/refundable.yaml lists them for 2025 and 2026)."""
    if g(p, "ny_income_tax") is None: return None
    return p["ny_income_tax"] + sum(g(p, k) or 0 for k in ("ny_real_property_tax_credit", "ny_supplemental_eitc", "ny_college_tuition_credit"))


def engine_rows(y, scen, eng, rows_out, ctx, excluded):
    orc = load(y)
    def A(rid, st, home, line, ev, orcname, ov, note=""):
        if ov is None or isinstance(ov, str) or ev is None: return
        evv = ev if isinstance(ev, bool) else ev
        o = bool(ov) if isinstance(ev, bool) else rhu(ov)
        rows_out.append(dict(year=y, id=rid, status=st, home=home, line=line, oracle=orcname, engine=evv, oracle_value=o, oracle_raw=ov,
                             diff=(0 if evv == o else 1) if isinstance(ev, bool) else evv - o, match=evv == o, note=note))
    def X(rid, what, why): excluded.append((y, rid, what, why))
    done = 0
    for sid, row in orc.items():
        st, home = row["status"], row["home"]; inp = scen[sid]["input"]; en = eng.get(sid)
        if eng_ret(en, st, 0) is None: continue
        done += 1
        pair = (en.get("detail") or {}).get("pairChoice") or {}
        fmode = {"standard": "std", "itemize": "itm"}.get(pair.get("federal"), "std") if st == "separate" else "free"
        ykf = [s.get("workInYonkers") is True and s["workState"] == "NY" for s in inp["spouses"]]
        for r in row["returns"]:
            i = r["i"]; v, d = eng_ret(en, st, i)
            rid = sid if st != "separate" else f"{sid}#{i + 1}"
            ctx[(y, rid)] = dict(values=v, detail=d, input=inp, status=st, home=home, ret=r, i=i, fmode=fmode)
            a = lambda line, ev, o, ov, note="": A(rid, st, home, line, ev, o, ov, note)
            p = pick(r, "pe", fmode); t = pick(r, "tc", fmode)
            ppl = r["people"]
            nj_worker = any(q["ws"] == "NJ" for q in ppl)
            # ---- federal: PE, TC, OTS, official table ----
            for name, key in [("fed_agi", "adjusted_gross_income"), ("fed_taxable_income", "taxable_income"),
                              ("fed_regular_tax", "regular_tax_before_credits"), ("fed_amt", "alternative_minimum_tax"),
                              ("fed_care_credit", "capped_cdcc"), ("fed_actc", "refundable_ctc"), ("fed_eitc", "eitc"),
                              ("fed_niit", "net_investment_income_tax"), ("fed_addl_medicare", "additional_medicare_tax"),
                              ("fed_salt_deduction", "salt_deduction"), ("fed_itemizes", "tax_unit_itemizes")]:
                a(name, v.get(name), "PE", g(p, key))
            if g(p, "non_refundable_ctc") is not None and g(p, "ctc_tax_liability_after_preceding_credits") is not None:
                a("fed_ctc_nonrefundable", v.get("fed_ctc_nonrefundable"), "PE", min(p["non_refundable_ctc"], max(0, p["ctc_tax_liability_after_preceding_credits"])))
            if v.get("fed_itemizes"):
                a("fed_itemized_total", v.get("fed_itemized_total"), "PE", g(p, "itemized_taxable_income_deductions"))
                a("fed_itemized_total", v.get("fed_itemized_total"), "TC", g(t, "c04470"))
            else:
                cap = 2000 if st == "joint" else 1000
                a("fed_std_deduction", v.get("fed_std_deduction"), "PE", None if g(p, "standard_deduction") is None else
                  p["standard_deduction"] + (min(r["derived"]["don"], cap) if y == 2026 else 0), note="PE std + IRC 170(p) amount (2026)")
                a("fed_std_deduction", v.get("fed_std_deduction"), "TC", g(t, "standard"))
            for name, key in [("fed_agi", "c00100"), ("fed_taxable_income", "c04800"), ("fed_regular_tax", "taxbc"), ("fed_amt", "c09600"),
                              ("fed_care_credit", "c07180"), ("fed_actc", "c11070"), ("fed_eitc", "eitc"), ("fed_niit", "niit"),
                              ("fed_addl_medicare", "ptax_amc")]:
                a(name, v.get(name), "TC", g(t, key))
            if g(t, "c07220") is not None: a("fed_ctc_nonrefundable", v.get("fed_ctc_nonrefundable"), "TC", t["c07220"] + (g(t, "odc") or 0))
            a("fed_total_tax", v.get("fed_total_tax"), "PE", SC.pe_fed_total(p) if p else None, note="PE income_tax + additional_medicare_tax")
            a("fed_total_tax", v.get("fed_total_tax"), "TC", SC.tc_fed_total(t) if t else None, note="TC iitax + ptax_amc")
            o = r.get("ots") or {}
            of = o.get("fed")
            if of:
                comparable = st != "separate" or bool(g(of, "Itemizing")) == bool(v.get("fed_itemizes"))
                if comparable:
                    a("fed_agi", v["fed_agi"], "OTS", g(of, "L11b") if g(of, "L11b") is not None else g(of, "L11"))
                    a("fed_taxable_income", v["fed_taxable_income"], "OTS", g(of, "L15")); a("fed_regular_tax", v["fed_regular_tax"], "OTS", g(of, "L16"))
                    a("fed_amt", v["fed_amt"], "OTS", g(of, "AMT_Form_6251_L11") or 0); a("fed_salt_deduction", v["fed_salt_deduction"], "OTS", g(of, "A7"))
                    a("fed_itemizes", v["fed_itemizes"], "OTS", g(of, "Itemizing"))
                    if v["fed_itemizes"]: a("fed_itemized_total", v["fed_itemized_total"], "OTS", g(of, "A17"))
                else:
                    X(rid, "OTS federal", f"OTS chooses itemizing for this return alone (Itemizing={int(bool(g(of, 'Itemizing')))}); the separate pair rule chose {pair.get('federal')}")
            a("fed_wages", v.get("fed_wages"), "Hand (box 1 from inputs + line 26)", rhu(sum(q["fedw"] for q in ppl)))
            ti = v.get("fed_taxable_income"); q = (d.get("federal") or {}).get("qdcgt")
            if ti is not None:
                if q: a("fed_regular_tax", v["fed_regular_tax"], "Official QDCGT worksheet + IRS Tax Table (hand)", qdcgt(ti, q["2"], q["3"], st, y))
                elif ti < 100000 and fed_tbl(st, y): a("fed_regular_tax", v["fed_regular_tax"], "Official IRS Tax Table", lookup(fed_tbl(st, y), ti))
            for k, q_ in enumerate(ppl):
                sfx = "ab"[q_["idx"]]
                ss = p.get("employee_social_security_tax") if p else None; md = p.get("employee_medicare_tax") if p else None
                if isinstance(ss, list): a(f"ss_{sfx}", v.get(f"ss_{sfx}"), "PE", ss[k])
                if isinstance(md, list): a(f"medicare_{sfx}", v.get(f"medicare_{sfx}"), "PE", md[k])
            try:
                contrib = sum(x["stateContribs"] for x in d["payroll"])
                taxes = [v.get("ny_tax", 0), v.get("nyc_tax", 0), v.get("yonkers_tax", 0), v.get("nj_total_tax", 0)]
                a("sched_a_line5a", d["stateIncomeTaxPaid"]["line5a"], "Hand formula (draft section 6: NY + NYC + Yonkers + NJ tax, each floored at 0, + state payroll)",
                  sum(max(0, x or 0) for x in taxes) + contrib)
            except (KeyError, TypeError):
                pass
            if home == "NJ":
                nj_home_rows(y, a, X, rid, st, v, d, r, p, o, ykf, inp)
                continue
            # ---- New York State resident return (IT-201) ----
            sep_ny_ok = True
            if st == "separate" and p and g(p, "ny_itemizes") is not None and bool(p["ny_itemizes"]) != bool(v.get("ny_itemizes")):
                sep_ny_ok = False
                X(rid, "PE New York deduction lines (IT-201 lines 34 to 39 and every line after)",
                  f"PE chose New York {'itemized' if p['ny_itemizes'] else 'standard'} for this return alone; the New York pair rule "
                  f"(draft 8B) chose {pair.get('ny')} for both, and PE ignores a forced ny_itemizes (README; ny_deductions.py takes the larger)")
            if p and sep_ny_ok:
                a("ny_deduction", v.get("ny_deduction"), "PE", g(p, "ny_deductions"))
                a("ny_exemptions", v.get("ny_exemptions"), "PE", g(p, "ny_exemptions"))
                a("ny_taxable_income", v.get("ny_taxable_income"), "PE", g(p, "ny_taxable_income"))
                if g(p, "ny_main_income_tax") is not None:
                    a("ny_tax_before_credits", v.get("ny_tax_before_credits"), "PE", p["ny_main_income_tax"] + (g(p, "ny_supplemental_tax") or 0))
                if g(p, "ny_household_credit") is not None:
                    a("ny_household_credit", v.get("ny_household_credit"), "PE", min(p["ny_household_credit"], rhu(p["ny_main_income_tax"] + (g(p, "ny_supplemental_tax") or 0))),
                      note="PE credit capped at PE's line 39 (the engine reports line 40 capped at line 39)")
                a("ny_escc", v.get("ny_escc"), "PE", g(p, "ny_ctc"))
                a("ny_care_credit", v.get("ny_care_credit"), "PE", g(p, "ny_cdcc"))
                if not nj_worker:
                    a("ny_eitc", v.get("ny_eitc"), "PE", g(p, "ny_eitc"))
                    a("ny_tax", v.get("ny_tax"), "PE", pe_ny_equiv(p), note="PE ny_income_tax + out-of-scope refundable credits added back")
                else:
                    X(rid, "PE ny_eitc and ny_tax", "the return has an NJ-1040NR: IT-201 line 41 (IT-112-R) and IT-215 line 15 read the resident credit, which PE does not model")
            ony = o.get("ny")
            if ony and y == 2025 and g(ony, "L38") is not None:
                ots_item = rhu(g(ony, "L34") or 0) != {"joint": 16050, "single": 8000, "hoh": 11200, "separate": 8000}[st]
                lim_ok = v["fed_agi"] <= IT196_TH[st] or not v.get("ny_itemizes")
                if st == "separate" and ots_item != bool(v.get("ny_itemizes")):
                    X(rid, "OTS IT-201 lines 34 to 40", "OTS picks the New York deduction for this return alone; the pair rule chose otherwise")
                elif not lim_ok:
                    X(rid, "OTS IT-201 lines 34 to 39", "itemizer with federal AGI above the IT-196 line 40 threshold: tenforty cannot pass IT-196 line 41 (README)")
                else:
                    a("ny_deduction", v.get("ny_deduction"), "OTS IT-201", g(ony, "L34"))
                    a("ny_exemptions", v.get("ny_exemptions"), "OTS IT-201", g(ony, "L36"))
                    a("ny_taxable_income", v.get("ny_taxable_income"), "OTS IT-201", g(ony, "L38"))
                    a("ny_tax_before_credits", v.get("ny_tax_before_credits"), "OTS IT-201", g(ony, "L39"))
                    if g(ony, "L40") is not None:
                        a("ny_household_credit", v.get("ny_household_credit"), "OTS IT-201", min(ony["L40"], g(ony, "L39") or 0))
            if y == 2025 and v.get("ny_taxable_income") is not None:
                a("ny_tax_before_credits", v.get("ny_tax_before_credits"), "Official NYS table / IT-201-I worksheets (hand)",
                  ny_base_2025(v["ny_taxable_income"], v.get("ny_federal_agi"), st))
                if st != "separate":
                    size = (1 if st in ("single", "hoh") else 2) + len(r["deps"])
                    hc = SC.ny_hh_credit_2025(v["fed_agi"], "joint" if st == "joint" else st, size)
                    a("ny_household_credit", v.get("ny_household_credit"), "Official NY household credit table (IT-201-I 2025)", min(hc, v["ny_tax_before_credits"]))
            # ---- New York City ----
            if home == "NYC":
                if p:
                    if sep_ny_ok:
                        a("nyc_taxable_income", v.get("nyc_taxable_income"), "PE", g(p, "nyc_taxable_income"))
                        a("nyc_tax_before_credits", v.get("nyc_tax_before_credits"), "PE", g(p, "nyc_income_tax_before_credits"))
                        a("nyc_school_credit", v.get("nyc_school_credit"), "PE", g(p, "nyc_school_tax_credit"))
                        a("nyc_tax", v.get("nyc_tax"), "PE", g(p, "nyc_income_tax"))
                        a("nyc_base_tax", v.get("nyc_base_tax"), "PE", g(p, "nyc_income_tax_before_refundable_credits"))
                        a("nyc_elimination_credit", v.get("nyc_elimination_credit"), "PE", g(p, "nyc_income_tax_elimination_credit"))
                    a("nyc_household_credit", v.get("nyc_household_credit"), "PE",
                      None if g(p, "nyc_household_credit") is None else min(p["nyc_household_credit"], g(p, "nyc_income_tax_before_credits") or 0),
                      note="PE credit capped at PE's line 47a")
                    a("nyc_eitc", v.get("nyc_eitc"), "PE", g(p, "nyc_eitc"))
                    a("nyc_care_credit", v.get("nyc_care_credit"), "PE", g(p, "nyc_cdcc"))
                if ony and y == 2025 and g(ony, "L47a") is not None:
                    ots_item = rhu(g(ony, "L34") or 0) != {"joint": 16050, "single": 8000, "hoh": 11200, "separate": 8000}[st]
                    if (st != "separate" or ots_item == bool(v.get("ny_itemizes"))) and (v["fed_agi"] <= IT196_TH[st] or not v.get("ny_itemizes")):
                        a("nyc_taxable_income", v.get("nyc_taxable_income"), "OTS IT-201", g(ony, "L47"))
                        a("nyc_tax_before_credits", v.get("nyc_tax_before_credits"), "OTS IT-201", g(ony, "L47a"))
                        a("nyc_household_credit", v.get("nyc_household_credit"), "OTS IT-201", min(g(ony, "L48") or 0, ony["L47a"]))
                        a("nyc_base_tax", v.get("nyc_base_tax"), "OTS IT-201", g(ony, "L54"))
                        a("nyc_school_credit", v.get("nyc_school_credit"), "OTS IT-201", (g(ony, "L69") or 0) + (g(ony, "L69a") or 0))
                if y == 2025 and v.get("nyc_taxable_income") is not None:
                    a("nyc_tax_before_credits", v.get("nyc_tax_before_credits"), "Official NYC table / rate schedule (hand)", nyc_tax_2025(v["nyc_taxable_income"], st))
                    a("nyc_school_credit", v.get("nyc_school_credit"), "Official IT-201-I lines 69, 69a (hand)", nyc_school(v["nyc_taxable_income"], v["fed_agi"], st))
            # ---- Yonkers ----
            if home == "Yonkers" and p:
                pyk = g(p, "ny_yonkers_income_tax"); pny = pe_ny_equiv(p)
                if nj_worker:
                    X(rid, "PE yonkers_surcharge", "the return has an NJ-1040NR: the resident credit lowers IT-201 line 46 and so line 55 (research 19 A3); PE has no resident credit")
                elif not sep_ny_ok:
                    pass
                elif pyk is not None and pyk < 0:
                    X(rid, "PE yonkers_surcharge", f"PE returns a negative surcharge ({pyk:.2f}): ny_yonkers_income_tax.py multiplies ny_income_tax ({p['ny_income_tax']:.2f}, below 0 after refundable credits) by 0.1675 with no floor; IT-201 line 55 is a tax line, so it cannot be negative (research 21 section 1b, H5)")
                else:
                    a("yonkers_surcharge", v.get("yonkers_surcharge"), "PE", pyk)
            if home in ("NY", "NYC") and p:
                yd = d.get("yonkers") or {}
                people = yd.get("people") or []
                if people:
                    small = [x for x in people if x["3b"] <= 30000]
                    if small:
                        X(rid, "PE Yonkers earnings tax (Y-203 line 6)", f"Yonkers wages {', '.join(str(x['3b']) for x in small)} at most 30,000: PE omits the Y-203 line 4 exclusion (ny_yonkers_income_tax.py comment, research 21 section 1a)")
                    else:
                        a("yonkers Y-203 line 6 (before the cap)", yd.get("sum"), "PE", g(p, "ny_yonkers_income_tax"),
                          note="PE nonresident part = 0.5% of the Yonkers wages input (federal wages of the Yonkers job)")
                    for x in people:
                        a("yonkers Y-203 line 6 (per person)", x["6"], "Hand Y-203 (exclusion table, 0.5%)", y203_line6(x["3b"]))
    return done


def nj_home_rows(y, a, X, rid, st, v, d, r, p, o, ykf, inp):
    """New Jersey home with a Yonkers job: NJ-1040 lines (PE, OTS), the IT-203 resident-basis line 38 (PE NY run), Y-203 line 6
    (PE NY resident-basis run, wages over 30,000; hand table for every wage)."""
    if r.get("pe_njp"): p = dict(p, **{k: val for k, val in r["pe_njp"].items() if k.startswith("nj_")})
    for line, key in [("nj_gross_income", "nj_agi"), ("nj_exemptions", "nj_total_exemptions"), ("nj_taxable_income", "nj_taxable_income"),
                      ("nj_tax_before_credits", "nj_main_income_tax"), ("nj_property_deduction", "nj_property_tax_deduction"),
                      ("nj_property_credit", "nj_property_tax_credit"), ("nj_ctc", "nj_ctc"), ("nj_eitc", "nj_eitc"), ("nj_care_credit", "nj_cdcc")]:
        a(line, v.get(line), "PE", g(p, key))
    onj = o.get("nj")
    if onj:
        a("nj_gross_income", v.get("nj_gross_income"), "OTS NJ-1040", g(onj, "L29")); a("nj_exemptions", v.get("nj_exemptions"), "OTS NJ-1040", g(onj, "L13"))
        a("nj_taxable_income", v.get("nj_taxable_income"), "OTS NJ-1040", g(onj, "L42")); a("nj_tax_before_credits", v.get("nj_tax_before_credits"), "OTS NJ-1040", g(onj, "L43"))
    X(rid, "nj_coj_credit and nj_total_tax (all tools)", "Schedule NJ-COJ with Yonkers tax (draft 9A, two schedules): no tool computes it (OTS takes box 9a as an input and has one schedule; PE has no NJ-COJ)")
    pr = pick(r, "pe_nyres", "free")
    if pr and g(pr, "ny_main_income_tax") is not None:
        a("ny_tax_before_credits", v.get("ny_tax_before_credits"), "PE (resident basis)", pr["ny_main_income_tax"] + (g(pr, "ny_supplemental_tax") or 0))
    yd = (d.get("yonkers") or {}).get("y203") or {}
    people = yd.get("people") or []
    if people:
        if all(x["3b"] > 30000 for x in people) and pr:
            a("yonkers Y-203 line 6 (before the cap)", yd.get("sum"), "PE (NY resident-basis run)", g(pr, "ny_yonkers_income_tax"),
              note="PE taxes the same Yonkers wages at 0.5% for a NY resident; PE gives 0 for a New Jersey household")
        elif people:
            X(rid, "PE Y-203 line 6 (New Jersey home)", "Yonkers wages at most 30,000: PE omits the Y-203 exclusion")
        for x in people:
            a("yonkers Y-203 line 6 (per person)", x["6"], "Hand Y-203 (exclusion table, 0.5%)", y203_line6(x["3b"]))


def tool_rows(y, scen):
    """Tool against the official 2025 tables and tool against tool, home households (no engine)."""
    out = []
    orc = load(y)
    def T(sid, st, home, line, left, lv, right, rv, income=None, note=""):
        if lv is None or rv is None or isinstance(lv, str) or isinstance(rv, str): return
        a, b = rhu(lv), rhu(rv)
        out.append(dict(year=y, id=sid, status=st, home=home, line=line, left=left, left_value=a, right=right, right_value=b, diff=a - b,
                        match=a == b, note=note, formula_value=None, income=income, agi=None))
    for sid, row in orc.items():
        st, home = row["status"], row["home"]
        if home == "NJ": continue
        for r in row["returns"]:
            rid = sid if st != "separate" else f"{sid}#{r['i'] + 1}"
            SC.TCTX[(y, rid)] = r
            p = pick(r, "pe", "std"); t = pick(r, "tc", "std"); o = r.get("ots") or {}; ony = o.get("ny")
            if p and t and st != "separate":   # separate: each tool is compared with the engine in the pair-chosen mode instead
                T(rid, st, home, "fed_total_tax", "PE", SC.pe_fed_total(p), "TC", SC.tc_fed_total(t))
            if y == 2025 and p and g(p, "ny_taxable_income") is not None:
                T(rid, st, home, "ny_tax_before_credits", "PE", p["ny_main_income_tax"] + (g(p, "ny_supplemental_tax") or 0),
                  "Official NYS table / IT-201-I worksheets (hand)", ny_base_2025(rhu(p["ny_taxable_income"]), rhu(g(p, "ny_agi")), st), income=rhu(p["ny_taxable_income"]))
                if home == "NYC" and g(p, "nyc_taxable_income") is not None:
                    T(rid, st, home, "nyc_tax_before_credits", "PE", g(p, "nyc_income_tax_before_credits"), "Official NYC table / rate schedule (hand)",
                      nyc_tax_2025(rhu(p["nyc_taxable_income"]), st), income=rhu(p["nyc_taxable_income"]))
                    T(rid, st, home, "nyc_school_credit", "PE", g(p, "nyc_school_tax_credit"), "Official IT-201-I lines 69, 69a (hand)",
                      nyc_school(rhu(p["nyc_taxable_income"]), rhu(p["adjusted_gross_income"]), st))
            if y == 2025 and ony and g(ony, "L38") is not None:
                T(rid, st, home, "ny_tax_before_credits", "OTS IT-201", g(ony, "L39"), "Official NYS table / IT-201-I worksheets (hand)",
                  ny_base_2025(rhu(ony["L38"]), rhu(g(ony, "L19")), st), income=rhu(ony["L38"]))
                if home == "NYC" and g(ony, "L47a") is not None:
                    T(rid, st, home, "nyc_tax_before_credits", "OTS IT-201", ony["L47a"], "Official NYC table / rate schedule (hand)",
                      nyc_tax_2025(rhu(ony["L47"]), st), income=rhu(ony["L47"]))
                ots_item = rhu(g(ony, "L34") or 0) != {"joint": 16050, "single": 8000, "hoh": 11200, "separate": 8000}[st]
                if p and g(p, "ny_taxable_income") is not None and st != "separate" and not (ots_item and (g(ony, "L19") or 0) > IT196_TH[st]):
                    T(rid, st, home, "ny_taxable_income", "PE", g(p, "ny_taxable_income"), "OTS IT-201", g(ony, "L38"))
                    T(rid, st, home, "ny_tax_before_credits", "PE", p["ny_main_income_tax"] + (g(p, "ny_supplemental_tax") or 0), "OTS IT-201", g(ony, "L39"))
                    if home == "NYC":
                        for line, pk, ok in [("nyc_tax_before_credits", "nyc_income_tax_before_credits", "L47a")]:
                            T(rid, st, home, line, "PE", g(p, pk), "OTS IT-201", g(ony, ok))
    return out
