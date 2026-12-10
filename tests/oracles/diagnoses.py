"""Diagnosis of every mismatch. Each rule was established by inspecting the scenario and the official text cited in it;
a mismatch no rule explains is reported as UNDIAGNOSED. Codes: ENGINE, ORACLE, MODEL, CONSEQ (see results.md)."""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
import status_checks as SC
_E = {}
CTX = {}   # (year, return id) -> values / detail / input / status / ret for the new filing statuses (status_checks.py)


def set_context(ctx):
    CTX.clear(); CTX.update(ctx)


def eng(year, sid):
    if (year, sid) in CTX: return CTX[(year, sid)]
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
IT196_TH_ST = {"joint": 408850, "single": 340700, "hoh": 374800, "separate": 204400}   # IT-196-I 2025 p.18 Table 1 (draft 8)
PE_IT196_2026 = {"joint": 418350, "single": 348600, "hoh": 383500, "separate": 209150}  # PE 2.201.4 parameter values for 2026
PE_UPRATE = ("[new c] MODEL: 2026 IT-196 line 40 / line 41 threshold. PE 2.201.4 uprates the 2025 Table 1 amount by inflation "
             "(parameters/gov/states/ny/tax/income/deductions/itemized/phase_out/start.yaml, 'uprating: gov.irs.uprating'; 2026 value "
             "{pe}); the engine keeps the published 2025 amount {th} because no 2026 IT-196-I is published (spec section 14, draft "
             "[OPEN 10]). In 2025, where both use the published amount, PE equals the engine on every such household")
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


NJ_THR_PE = ("[new c] MODEL: NJ no-tax threshold. NJ-1040 line 29 is at or below the filing threshold, so the engine puts 0 on line 43 "
             "(N.J.S.A. 54A:2-4, spec section 9 since 2026-12-10, research 13); PE's nj_main_income_tax is the table amount before that "
             "rule, which PE applies later in nj_income_tax_before_refundable_credits (its nj_income_tax is compared on the total line)")
NY26_FLOOR = ("[new c] MODEL: 2026 NY gifts. The engine puts the full cash gifts on IT-196 line 16 (option ny2026CharityUsesFederalFloor "
              "false, decision 2026-12-09, Tax Law 615(a)); PE 2.201.4 takes them after the federal 0.5% floor (ny_itemized_deductions_max: "
              "'New York follows current federal rules'). The difference is at most 0.5% of AGI (less after the IT-196 line 46 reduction). "
              "No 2026 IT-196 is published, so neither is confirmed")


AMT68_D = ("[d] ENGINE not yet on the spec rule (docs/spec.md section 6, row 'AMT and the itemized limitation'; decision 2026-12-10; "
           "research 25): IRC 56(b)(1)(E) 'Section 68 shall not apply', so alternative minimum taxable income is figured from the itemized "
           "deductions before the 2026 limitation (Form 6251 line 3 = minus the reduction). This engine run still follows the draft 2026 "
           "Form 6251 literally, so the limitation ({red}) stays in line 4 and the tentative minimum tax is {rate} of it ({eff}) too high. "
           "PE applies the rule and equals the hand Form 6251 (research 24, row 6)")
TC_AMT68 = ("[new b] ORACLE: Tax-Calculator keeps the 2026 itemized limitation (c21060 - c04470 = {red:,.2f}) inside alternative minimum "
            "taxable income (calcfunctions.py AMT block adds back SALT and undoes only the old Pease limit, research 25 section 7); IRC "
            "56(b)(1)(E): 'Section 68 shall not apply'. PE removes it, so its tentative minimum tax is {rate} x {red:,.2f} lower")
TC_AMT68_E = ("[new b] ORACLE: Tax-Calculator keeps the 2026 itemized limitation ({red}) inside alternative minimum taxable income "
              "(calcfunctions.py AMT block adds back SALT and undoes only the old Pease limit; research 25 section 7). IRC 56(b)(1)(E) "
              "'Section 68 shall not apply' takes it out, as docs/spec.md section 6 does (decision 2026-12-10), so Tax-Calculator's "
              "tentative minimum tax is {rate} of it ({eff}) higher than the engine's")


AMT_LINE10 = ("CONSEQ: Form 6251 line 10 (F6251-25: 'Add Form 1040 or 1040-SR, line 16 ... Subtract from the result Schedule 3 "
              "(Form 1040), line 1'; line 11 'Subtract line 10 from line 9'). The tentative minimum tax (line 9) is the same in both "
              "(AMT {eng:,} + regular tax {ert:,} = {tmt:,}); only the regular tax it is compared with differs ({rd:+} in the engine, "
              "see fed_regular_tax for this scenario), so AMT moves by the opposite amount")


def amt_line10_rule(r, other):
    """AMT = line 9 - line 10: when both sides owe AMT and the AMT difference is exactly minus the same tool's regular-tax
    difference (whole dollars, $1 for the tool's cents), the tentative minimum taxes agree and the cause is the regular tax."""
    reg = other("fed_regular_tax", r["oracle"])
    if not reg or reg["match"]: return None
    try: eng_amt, orc_amt = float(r["engine"]), float(r["oracle_value"])
    except (TypeError, ValueError): return None
    if eng_amt <= 0 or orc_amt <= 0 or abs(r["diff"] + reg["diff"]) > 1: return None
    ert = int(float(reg["engine"]))
    return AMT_LINE10.format(eng=int(eng_amt), ert=ert, tmt=int(eng_amt) + ert, rd=reg["diff"])


def amt68_rule(e, d, orc):
    """2026 AMT and the itemized limitation: engine against PE (engine not yet on the rule) or Tax-Calculator (keeps the limitation).
    The rate is 26% or 28%, times 1.5 inside the exemption phase-out (research 25, 'Size of the effect'). d = engine - oracle."""
    v = e["values"]
    lim = ((((e.get("detail") or {}).get("federal") or {}).get("scheduleA") or {}).get("limitation") or {})
    red = lim.get("8") or 0
    if not (v.get("fed_itemizes") and red > 0): return None
    for rate in (0.26, 0.28, 0.39, 0.42):
        eff = rate * red
        if abs(abs(d) - eff) > max(1.5, 0.01 * eff): continue
        fmt = dict(red=f"{red:,.0f}", rate=f"{rate:.0%}", eff=f"{eff:,.0f}")
        if orc.startswith("TC") and d < 0: return TC_AMT68_E.format(**fmt)
        if orc.startswith("PE") and d > 0: return AMT68_D.format(**fmt)
    return None
TC_CTC_BOTH = ("[new b] CONSEQ: Schedule 8812 Credit Limit Worksheet A line 1 is Form 1040 line 18 and line 2 subtracts the Form 2441 "
               "credit (Schedule 3 line 2), so both TC differences move this line: its formula regular tax ({rt:+}, known bug 1) and its "
               "care credit ({cc:+}, exact=0 fractional phase-down step, calcfunctions.py F2441). By hand: nonrefundable = min(credit, "
               "{tax} - {care}) = {nr}, the engine's value (research 24, row 3)")
PE_NY_WS1 = ("[new b] ORACLE: PE's 2026 first tax computation worksheet adds a fixed incremental benefit ({ib} x {frac:.4f} = {sup:,.2f}, "
             "parameters/gov/states/ny/tax/income/supplemental/incremental_benefit, first bracket) for every taxable income; the "
             "published worksheet (IT-2105-I 2026, worksheet {ws}) takes line 3 = taxable income x 5.90% minus line 4 = the rate-schedule "
             "tax, which is {l5:,.2f} here because taxable income is below the 5.90% bracket. PE's unrounded rate-schedule bases add the rest")
PE_NY_EDGE26 = ("[new b] ORACLE: PE's NY supplemental tax looks up the worksheet bands with a lower-inclusive bracket "
                "(ny_supplemental_tax_recapture_base.py: 'p.single.calc(taxable_income)' without right=True), so taxable income exactly "
                "{x:,} goes to the next worksheet; IT-2105-I 2026 worksheet {ws}: 'your taxable income is ${x:,} or less'")
MED_FSA = ("[new b] MODEL: PE gives a NJ medical expense deduction of {med:,.0f}: the harness passes the health FSA as "
           "pre_tax_health_insurance_premiums (PE has no health FSA input) and nj_medical_expense_deduction.py adds those premiums to "
           "medical expenses over 2% of NJ gross income; medical deductions are outside the spec scope (spec section 1 scope table), "
           "and the FSA salary reduction is not itself a medical expense")
PE_NY_CENTS196 = ("[new b] ORACLE: rounding. PE keeps cents through IT-196 ({raw:,.2f}); IT-203-I 'Entering whole dollar amounts': "
                  "'round cents to the nearest dollar ... This includes amounts on any ... schedules', so IT-196 lines 41, 42 and 46 are "
                  "whole dollars and line 49 is the engine's value (research 24, row 7)")


def diagnose(r, row):
    y, sid, line, orc, d = r["year"], r["id"], r["line"], r["oracle"], r["diff"]
    e = eng(y, sid); v = e["values"]; inp = e["input"]; det = e["detail"]
    other = lambda ln, o: row.get((y, sid, ln, o))
    ti = v["fed_taxable_income"]
    if sid == "S64" and orc.startswith("PE"): return FSA
    if line in ("fed_total_tax", "nj_total_tax"): return None   # second pass (diagnose_totals)
    if v["nj_gross_income"] <= 20000 and line in ("nj_tax_before_credits",) and orc.startswith("OTS") and d > 0: return NJLOW
    njthr = 10000 if e.get("status") in ("single", "separate") else 20000
    if line == "nj_tax_before_credits" and orc == "PE" and v["nj_gross_income"] <= njthr and v["nj_tax_before_credits"] == 0 and d < 0:
        return NJ_THR_PE
    if line in ("ny_deduction", "ny_taxable_income", "ny_tax_before_credits") and orc.startswith("PE") and y == 2026 and v["ny_itemizes"] \
            and inp["donations"] > 0 and v["fed_agi"] <= IT196_TH_ST.get(e.get("status", "joint"), 408850):
        sign = 1 if line == "ny_deduction" else -1
        if 0 < sign * d <= round(0.005 * v["fed_agi"]) + 1:
            return NY26_FLOOR if line == "ny_deduction" else "CONSEQ: " + NY26_FLOOR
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
    if line == "fed_amt" and y == 2026 and orc in ("PE", "TC"):
        rule = amt68_rule(e, d, orc) or amt_line10_rule(r, other)
        if rule: return rule
        if sid == "S47" and orc == "TC" and abs(d) <= 1:
            return "CONSEQ: TC taxable income is $16 higher (2/37 vs 5.4% itemized limitation); AMT within $1"
    if line == "ss_a+ss_b" and orc == "TC" and abs(d) <= 1:
        return "MODEL: rounding. Engine reports each spouse's W-2 social security tax in whole dollars; TC sums unrounded cents"
    # ---------------- New Jersey
    if line == "nj_tax_before_credits":
        off = other("nj_tax_before_credits", "Official NJ table / rate schedule")
        jc = e.get("status", "joint") in ("joint", "hoh")   # the 70,000-80,000 correction exists only in the joint column
        if orc.startswith("Official"): return NJTAB if jc and 70000 <= v["nj_taxable_income"] < 80000 else None
        if orc == "PE":
            o = other("nj_taxable_income", "PE")
            if o and not o["match"]: return "CONSEQ: PE NJ taxable income differs (see nj_taxable_income)"
            if v["nj_taxable_income"] < 100000 and abs(d) <= 2:
                return K1 if off and off["match"] else K1.replace("the engine equals the official table row in this scenario",
                                                                    "here the engine is also $1 off the table (ENGINE row above)")
        if orc.startswith("OTS"):
            if jc and 70000 <= v["nj_taxable_income"] < 80000 and off and off["match"]:
                return ("ORACLE (new): OTS computes NJ table rows 70,000-80,000 from the rate schedule's 1,154.50 subtraction "
                        "(ots_2024_NJ_1040.cpp TaxRateFunction), $1 above the official NJ Tax Table, which equals the engine")
            if v["nj_taxable_income"] % 50 == 0 and v["nj_taxable_income"] < 100000 and 0 < d <= 3:
                s = ("ORACLE: known bug 2 (file 06): OTS takes the NJ Tax Table row below at exact $50 multiples (taxable "
                     f"{v['nj_taxable_income']})")
                return s if off and off["match"] else s + "; the engine is also $1 high here (ENGINE row above)"
    if line == "nj_coj_credit":
        if orc.startswith("Hand"):
            if e.get("status", "joint") in ("joint", "hoh") and 70000 <= det["nj"]["lines"]["39"] - v["nj_property_deduction"] < 80000: return "CONSEQ: " + NJTAB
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
        stt = e.get("status", "joint")
        if orc.startswith("PE") and y == 2026 and v["fed_agi"] > IT196_TH_ST[stt]:
            t = PE_UPRATE.format(pe=f"{PE_IT196_2026[stt]:,}", th=f"{IT196_TH_ST[stt]:,}")
            return t if line == "ny_deduction" else "CONSEQ: " + t
        if orc.startswith("OTS"):
            if v["fed_agi"] > IT196_TH_ST[stt]: return OTS_NOCMP.replace("FAGI > $408,850", f"FAGI > ${IT196_TH_ST[stt]:,}")
            if stt == "joint" and 338850 < v["fed_agi"] <= IT196_TH[y]: return OTS_IT196 if line == "ny_deduction" else "CONSEQ: " + OTS_IT196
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
    if line == "nj_total_tax" and v["nj_gross_income"] <= 20000 and v["nj_tax_before_credits"] > 0 and abs(d - exp - v["nj_tax_before_credits"]) <= 2:
        return "CONSEQ of " + ", ".join(causes + ["the NJ low-income rule"]) + ". " + NJLOW
    t43 = idx.get((y, sid, "nj_tax_before_credits", orc))
    if line == "nj_total_tax" and orc == "PE" and t43 and not t43["match"] and ("NJ no-tax threshold" in t43["diagnosis"] or "at or below the filing threshold" in t43["diagnosis"]):
        rest = exp - dict(parts)["nj_tax_before_credits"] * t43["diff"]   # PE's nj_income_tax applies the no-tax threshold, so line 43 does not reach PE's total
        if abs(d - rest) <= 2:
            others = [c for c in causes if c != "nj_tax_before_credits"]
            return (f"CONSEQ: line 43 differs only before PE applies the NJ no-tax threshold (equal in PE's total); the rest is "
                    f"{', '.join(others) or 'rounding'} (sum {rest})") + (" [new c]" if not others else "")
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


def is_home(r):
    return r.get("home", "NJ") != "NJ" or r["id"].startswith("NJY")


def diagnose_all(rows):
    idx = {(r["year"], r["id"], r["line"], r["oracle"]): r for r in rows}
    for r in rows:
        if r["match"]: r["diagnosis"] = ""; r["class"] = ""; continue
        if is_home(r):
            r["diagnosis"], r["class"] = "UNDIAGNOSED", "d"; continue
        r["diagnosis"] = (status_rules(r, idx) or from_tool_rows(r) if r.get("status", "joint") != "joint" else None) \
            or diagnose(r, idx) or "UNDIAGNOSED"
        r["class"] = klass(r["diagnosis"])
    import home_diagnoses as HD
    HD.CTX = CTX
    for _pass in (False, True, True):   # later passes: rows built from lines diagnosed in an earlier pass
        for r in rows:
            if r["match"] or not is_home(r) or r["class"] != "d": continue
            res = HD.diagnose_home(r, idx, second=_pass)
            if res: r["diagnosis"], r["class"] = res
    for t in TOOLIDX.values():   # home tool-vs-tool totals: each tool's difference from the engine is diagnosed
        if t.get("home", "NJ") == "NJ" or t["match"] or t.get("class") != "d" or t["right"].startswith(("Official", "Hand")): continue
        a, b = idx.get((t["year"], t["id"], t["line"], t["left"])), idx.get((t["year"], t["id"], t["line"], t["right"]))
        if a and b and all(o["match"] or o["class"] in ("A", "B", "C") for o in (a, b)) and abs(t["diff"] - (b["diff"] - a["diff"])) <= 1:
            bad = [o for o in (a, b) if not o["match"]]
            t["class"] = max((o["class"] for o in bad), key=lambda k: HD.RANKH[k]) if bad else "B"
            t["diagnosis"] = "CONSEQ: each tool's difference from the engine is diagnosed (" + "; ".join(f"{o['oracle']}: {o['diagnosis'][:100]}" for o in bad) + ")"
    for r in rows:   # second pass: status rules that read other diagnoses of the same return
        if r["match"] or is_home(r) or r.get("status", "joint") == "joint" or r["diagnosis"] != "UNDIAGNOSED": continue
        r["diagnosis"] = status_rules(r, idx) or "UNDIAGNOSED"; r["class"] = klass(r["diagnosis"])
    for r in rows:   # totals after their components
        if r["match"] or r["line"] not in ("fed_total_tax", "nj_total_tax") or is_home(r): continue
        r["diagnosis"] = diagnose_total(r, idx) or "UNDIAGNOSED"
        r["class"] = klass(r["diagnosis"])


# ---------------------------------------------------------------------------------------------------------------------
# Filing statuses single, hoh, separate. Engine rows go through status_rules() first, then the joint rules above.
TC_MFS_CARE = ("[new b] ORACLE: Tax-Calculator has no IRC 21(e)(2) rule (a married person filing separately gets no child "
               "and dependent care credit unless considered unmarried): calcfunctions.py F2441 reads MARS only for the "
               "phase-down step table and line 5 ('earned_s_eff = earned_s if MARS == 2 else earned_p'), so it gives MARS 3 the credit. "
               "PE (cdcc_filing_status_eligible.py: '~separate | treated_as_unmarried') and the draft spec (section 6) give 0")


def _tool_key(orc):
    return "pe_nj" if orc == "PE" else "tc" if orc == "TC" else None


PE_NY_MAX = ("[new b] ORACLE: PE cannot run the New York separate pair rule. ny_deductions.py returns max(ny_itemized_deductions, "
             "ny_standard_deduction) and ignores the ny_itemizes input, so the 'both forced standard' and 'both forced itemize' runs "
             "come out identical and each PE return takes its own larger deduction. The engine follows the draft spec section 8 pair "
             "rule (both returns itemize, IT-196 line 49 even when smaller than 8,000); the return shown is the one whose own itemized "
             "amount is below 8,000")


def status_rules(r, idx):
    y, sid, line, orc, d = r["year"], r["id"], r["line"], r["oracle"], r["diff"]
    e = eng(y, sid)
    if line.startswith("ny_pair_choice") and orc.startswith("PE"):
        return PE_NY_MAX
    if line.startswith("fed_pair_choice") and orc.startswith("TC"):
        for k, o in TOOLIDX.items():
            if k[0] == y and k[1].split("#")[0] == sid and k[2].startswith("fed_salt_deduction") and o["left"] == "TC" \
                    and o["right"].startswith("Hand SALT") and not o["match"] and o.get("class") == "b":
                return "CONSEQ: TC's itemized total is low on a return of this pair, so TC's pair comparison picks standard: " + o["diagnosis"][:200]
    if "ret" not in e: return None
    st, ret, v = e["status"], e["ret"], e["values"]
    if line == "fed_amt" and y == 2026 and (orc.startswith("PE") or orc.startswith("TC")):
        rule = amt68_rule(e, d, orc)
        if rule: return rule
    if st == "separate" and orc.startswith("PE") and line in ("ny_deduction", "ny_taxable_income", "ny_tax_before_credits") \
            and ((e["detail"] or {}).get("ny") or {}).get("lines", {}).get("33") is not None:
        pe_ded = SC.g((ret.get("pe_ny") or {}).get("itm"), "ny_deductions")
        own = e["detail"]["ny"]["lines"]["33"]
        if pe_ded is not None and SC.rhu(pe_ded) != own and SC.rhu(pe_ded) == max(own, 8000) and own < 8000:
            return PE_NY_MAX
    other = lambda ln, o: idx.get((y, sid, ln, o))
    known = lambda o: o is not None and not o["match"] and o.get("diagnosis") not in (None, "", "UNDIAGNOSED") and o.get("class") != "d"
    raw = r.get("oracle_raw")
    if line in ("fed_actc", "fed_ctc_nonrefundable", "fed_care_credit") and abs(d) == 1 and isinstance(raw, float) \
            and abs(abs(raw - math.floor(raw)) - 0.5) < 1e-6:
        return (f"[new c] MODEL: rounding. {orc} keeps the tax in cents ({raw:,.2f} here); Form 1040 line 16 and Schedule 8812 / "
                "Form 2441 lines are whole dollars (spec: General rounding rules), so the engine's line is $1 different")
    if line in ("fed_care_credit", "fed_ctc_nonrefundable", "fed_actc"):
        rt = other("fed_regular_tax", orc)
        if known(rt) and abs(d) <= abs(rt["diff"]) + 1:
            return f"CONSEQ: {orc} regular tax differs ({rt['diff']:+}), and this credit is limited by the tax: " + rt["diagnosis"][:150]
        if line != "fed_care_credit":
            cc = other("fed_care_credit", orc)
            if known(cc) and abs(d) <= abs(cc["diff"]) + 1:
                return "CONSEQ: the care credit differs, which moves the Schedule 8812 tax-liability limit: " + cc["diagnosis"][:150]
    if line in ("fed_ctc_nonrefundable", "fed_actc") and orc == "TC":
        rt, cc = other("fed_regular_tax", orc), other("fed_care_credit", orc)
        tcv = SC.pick_mode(ret, "tc", "free") or {}
        if known(rt) and known(cc) and isinstance(tcv.get("c07220"), float) and isinstance(tcv.get("taxbc"), float):
            nr = max(0, v["fed_regular_tax"] + v["fed_amt"] - v["fed_care_credit"])
            tc_nr = tcv["taxbc"] + (tcv.get("c09600") or 0) - (tcv.get("c07180") or 0)
            if abs(tcv["c07220"] - tc_nr) < 0.01 and v["fed_ctc_nonrefundable"] == nr \
                    and abs(d) <= abs(rt["diff"]) + abs(cc["diff"]) + 1:
                return TC_CTC_BOTH.format(rt=-rt["diff"], cc=-cc["diff"], tax=v["fed_regular_tax"] + v["fed_amt"],
                                          care=v["fed_care_credit"], nr=v["fed_ctc_nonrefundable"])
    if orc.startswith("PE") and line == "ny_tax_before_credits" and y == 2026 and st in ("single", "hoh", "separate"):
        pny = SC.pick_mode(ret, "pe_ny", "std") or {}
        ti, agi = v["ny_taxable_income"], v["ny_federal_agi"]
        top, low, ib, ws = (269300, 107650, 787, 12) if st == "hoh" else (215400, 80650, 567, 7)
        sup = pny.get("ny_supplemental_tax")
        if ti == top and agi > 107650 and d < 0: return PE_NY_EDGE26.format(x=top, ws=ws)
        if isinstance(sup, float) and 107650 < agi < 157650 and ti < low:
            frac = min(1, (agi - 107650) / 50000)
            sched = [s for s in ({"hoh": [(20900, 879, .054)], "single": [(13900, 586, .054)]}["hoh" if st == "hoh" else "single"]) if ti > s[0]]
            if sched and abs(sup - ib * frac) < 0.05:
                o, b, rate = sched[-1]
                return PE_NY_WS1.format(ib=ib, frac=frac, sup=sup, ws=ws, l5=ti * 0.059 - (b + rate * (ti - o)))
    if line == "nj_taxable_income" and orc == "PE":
        med = (SC.pick_mode(ret, "pe_nj", "free") or {}).get("nj_medical_expense_deduction")
        if isinstance(med, float) and med > 0 and abs(d - med) <= 1 and any((s.get("healthFsa") or 0) > 0 for s in e["input"]["spouses"]):
            return MED_FSA.format(med=med)
    if orc.startswith("PE") and line == "ny_deduction" and abs(d) == 1 and isinstance(raw, float) and abs(raw - round(raw)) > 0.004 \
            and v.get("ny_itemizes"):
        return PE_NY_CENTS196.format(raw=raw)
    if orc.startswith("PE") and line == "ny_taxable_income":
        nd = other("ny_deduction", orc)
        if known(nd) and nd["diff"] == -d and "whole dollar" in nd["diagnosis"]:
            return "CONSEQ: PE New York deduction differs by its cents: " + nd["diagnosis"][:200]
    if line == "nj_care_credit":
        fc = other("fed_care_credit", orc)
        if known(fc): return "CONSEQ: the NJ care credit is a share of the federal care credit, which differs: " + fc["diagnosis"][:150]
    tool = _toolname(orc)
    if tool in ("PE", "TC") and not v.get("fed_itemizes"):
        it = other("fed_itemizes", "PE")
        if it and not it["match"]:
            if line == "fed_itemizes": return ELECT
            if line in ("fed_std_deduction", "fed_taxable_income", "fed_amt", "fed_total_tax", "fed_regular_tax"):
                return "CONSEQ: the tools elect to itemize here and the engine does not: " + ELECT
    if orc.startswith("PE") and line in ("ny_eitc (IT-215 line 16)", "nj_eitc"):
        fe = other("fed_eitc", "PE")
        if known(fe): return "CONSEQ: the state credit is a share of the federal EIC, which differs in PE: " + fe["diagnosis"][:200]
    if orc.startswith("PE") and line in ("ny_taxable_income", "ny_tax_before_credits"):
        fa = other("fed_agi", "PE")
        nti = other("ny_taxable_income", orc)
        if line == "ny_taxable_income" and known(fa) and d == fa["diff"]:
            return "CONSEQ: PE federal AGI differs by the same amount (New York starts from federal AGI): " + fa["diagnosis"][:200]
        if line == "ny_tax_before_credits" and known(nti):
            return "CONSEQ: PE New York taxable income differs: " + nti["diagnosis"][:200]
    if line == "nj_coj_credit" and v.get("nj_tax_before_credits", 1) == 0 and v.get("nj_gross_income", 99999) <= (20000 if st == "hoh" else 10000):
        return ("[new b] ORACLE: NJ gross income is at or below the filing threshold, so NJ-1040 line 43 is 0 and the credit for tax "
                "paid to New York (limited to the NJ tax, NJ-COJ line 9) is 0. OTS puts 0 on line 43 but still fills the credit from "
                "the table tax, and the hand NJ-COJ check uses the table tax without the threshold; neither has a tax effect here")
    if line == "nj_property_deduction" and orc.startswith("OTS") and v.get("nj_gross_income", 99999) <= (20000 if st == "hoh" else 10000):
        return ("[new b] ORACLE: NJ gross income is at or below the filing threshold; the engine (and PE, nj_property_tax_deduction_"
                "eligible) give no property tax deduction there, OTS still fills it. No tax effect: line 43 is 0 either way")
    if line in ("fed_itemized_total", "fed_taxable_income"):
        lim = (((e["detail"] or {}).get("federal") or {}).get("scheduleA") or {}).get("limitation") or {}
        if lim.get("8") and abs(d) <= 6 and abs(abs(d) - abs(lim["1"] if False else 0)) >= 0:
            exp = min(lim.get("6", 0), lim.get("7", 0)) * (2 / 37 - 0.054) if lim.get("6") is not None else None
            if exp is not None and abs(abs(d) - abs(exp)) <= 1:
                return Y5_4
        if isinstance(raw, float) and abs(d) == 1 and abs(abs(raw - math.floor(raw)) - 0.5) < 1e-6:
            return (f"[new c] MODEL: rounding. {orc} keeps cents ({raw:,.2f}); the engine rounds each Schedule A line to whole dollars "
                    "before taxable income (spec: General rounding rules)")
        sd = other("fed_salt_deduction", orc)
        if known(sd) and abs(d - (sd["diff"] if line == "fed_itemized_total" else -sd["diff"])) <= 1:
            return "CONSEQ: Schedule A line 5e differs: " + sd["diagnosis"][:200]
        tool = _toolname(orc)
        for k, o in TOOLIDX.items():
            if k[0] == y and k[1] == sid and k[2].startswith("fed_salt_deduction") and o["left"] == tool \
                    and o["right"].startswith("Hand SALT") and not o["match"] and o.get("class") != "d" \
                    and abs(d - (-o["diff"] if line == "fed_itemized_total" else o["diff"])) <= 1:
                return f"CONSEQ: {tool} Schedule A line 5e is off the hand SALT worksheet, which the engine equals: " + o["diagnosis"][:200]
    if orc == "TC" and st == "separate" and line == "fed_care_credit" and d < 0 and v.get("fed_care_credit", 0) == 0:
        return TC_MFS_CARE
    if orc == "TC" and st == "separate" and line in ("fed_ctc_nonrefundable", "fed_actc", "fed_total_tax", "fed_regular_tax", "fed_amt"):
        c = other("fed_care_credit", "TC")
        if c and not c["match"] and c.get("diagnosis", "").find("21(e)(2)") >= 0 and line != "fed_total_tax":
            return "CONSEQ: TC gives a separate filer the care credit (IRC 21(e)(2) not modelled), which moves the Schedule 8812 tax-liability limit [new b]"
    # PE Form 2441 line 26 against the line 26 derived from the inputs (draft section 6 Part III)
    if orc == "PE" and line.startswith("fed_"):
        pk = _tool_key(orc)
        mode = next(iter(ret.get(pk) or {}), None)
        pl26 = None
        for m, out in (ret.get(pk) or {}).items():
            if isinstance(out.get("taxable_dependent_care_benefits"), float): pl26 = out["taxable_dependent_care_benefits"]; break
        dl26 = ret["derived"]["line26"]
        if pl26 is not None and abs(pl26 - dl26) > 0.5:
            cause = []
            if ret["derived"]["forfeited"] > 0:
                cause.append(f"PE taxes the forfeited {ret['derived']['forfeited']:,.0f} (it has no forfeiture: taxable = benefits - exclusion, "
                             "taxable_dependent_care_benefits.py); the spec forfeits it (section 3 check 11)")
            if st == "separate" and ret["derived"].get("other_box1") is not None and ret["derived"]["other_box1"] < ret["person"]["box1"]:
                cause.append("PE's one-person separate return limits the exclusion by the filer's own earned income only "
                             "(dependent_care_assistance_exclusion.py uses min_head_spouse_earned); Form 2441 line 19 for a separate "
                             f"filer is the other spouse's earned income ({ret['derived']['other_box1']:,.0f})")
            if st == "separate" and ret["derived"]["line16"] == 0 and ret["person"]["dc"] > 0:
                cause.append("line 16 is 0 on this return (the childcare belongs to the other return, draft section 6 Part III)")
            if cause and line == "fed_agi" and abs(d - (dl26 - pl26)) <= 1:
                return (f"[new b] MODEL: Form 2441 line 26. PE {pl26:,.2f}, derived from the inputs {dl26:,.2f}: " + "; ".join(cause))
            a = other("fed_agi", orc)
            if cause and a and not a["match"]:
                return "CONSEQ: PE AGI differs by its Form 2441 line 26 (see fed_agi for this return) [new b]"
    return None


TC_MFS_SALT = ("[new b] ORACLE: Tax-Calculator's separate SALT cap takes the full 30% reduction from the halved cap (calcfunctions.py: "
               "'salt_cap = max(0., salt_cap - salt_excess_agi * ID_AllTaxes_c_po_rate)' with ID_AllTaxes_c mseparate 20,000 and floor "
               "5,000), so it reaches the floor at AGI 300,000; IRC 164(b)(6)(B) halves the limitation after the reduction (draft section 6 "
               "SALT row, research 14 S30 and worked examples 3 to 5), and PE (salt_cap.py, separate_fraction) does the same: floor at 350,000")
OTS_MFS_SALT = ("[new b] ORACLE: OpenTaxSolver gives a separate filer Schedule A line 5e = min(line 5d, 20,000 / 20,200) with no MAGI "
                "reduction; the hand worksheet (draft section 6 SALT row: L8 = 40,000 - 30% x (AGI - 250,000), L9 floor 10,000, then halved) "
                "gives less. The OTS 2025 source is not shipped with tenforty, so this is shown by the hand check only")
PE_L26_OWN = ("[new b] ORACLE: PE's separate return limits the dependent care exclusion by the filer's own earned income "
              "(dependent_care_assistance_exclusion.py: 'earned_income_limit = tax_unit(\"min_head_spouse_earned\")', a one-person tax "
              "unit); Form 2441 line 19 for a separate filer is the other spouse's earned income (draft section 6 Part III)")
PE_L26_FORFEIT = ("[new b] MODEL: PE has no forfeiture: taxable benefits = benefits - exclusion (taxable_dependent_care_benefits.py: "
                  "'unit_taxable = max_(unit_benefits - exclusion, 0)'), so an unused FSA becomes wages; the draft spec forfeits it "
                  "(section 3 check 11, Form 2441 line 14) and the harness feeds the forfeited amount to PE as benefits")
PE_L26_PART3 = ("[new b] ORACLE: PE's one-person separate return sees no qualifying expenses on the return without the childcare "
                "(Form 2441 line 16 is on the childcare return only, draft section 6 Part III), so it taxes the whole benefit")


PE_SALT_AGI = ("[new b] MODEL: PE caps the SALT deduction at AGI minus exemptions (salt_deduction.py, simulation option "
               "gov.simulation.limit_itemized_deductions_to_taxable_income, default true); Schedule A has no such cap. Taxable income "
               "is 0 either way, so no tax changes")


OTS_DEDTHRESH = {"joint": 338850, "single": 282400, "hoh": 310600, "separate": 169400}   # ots_2024_NY_IT201.cpp lines 1342-1350
OTS_IT196_ST = ("ORACLE: OTS applies the IT-196 line 40 limitation above federal AGI {ots} for {st} (ots_2024_NY_IT201.cpp lines "
                "1342-1350, the threshold table it also uses for joint, where it gives the known 338,850); IT-196-I 2025 Table 1 applies it "
                "only above {off}, and this return's federal AGI is {agi}")
NJ_PROP_LOW = ("[new b] MODEL: NJ gross income is at or below the filing threshold, so line 43 is 0 either way. PE then allows no "
               "property tax deduction (nj_property_tax_deduction_eligible.py: 'income_eligible = nj_agi > p.filing_threshold'); OTS "
               "fills line 41. No tax changes")
PE_NY_EDGE = ("[new b] ORACLE: PE's NY supplemental tax looks up the worksheet bands with a lower-inclusive bracket "
              "(ny_supplemental_tax_recapture_base.py: 'p.single.calc(taxable_income)' without right=True), so taxable income exactly at "
              "the first worksheet's top ({x:,}) goes to the next worksheet; IT-203-I worksheet 1 covers taxable income '{x:,} or less'")


TC_ZERO_AGI = ("[new b] ORACLE: Tax-Calculator zeroes the Schedule A lines when the itemized and standard runs give the same tax "
               "and that tax is 0 (calculator.py _calc_one_year: 'tied = ... std_taxes > 0.'; 'itemizing = np.where(tied, item > std, "
               "item_taxes < std_taxes)'; then c18300 = 0 when not itemizing), so at federal AGI 0 its forced-itemize run reports SALT 0. "
               "With $1 of interest the same run reports c18300 6,500, the hand worksheet value. No tax changes")
OTS_NY_TENTH = ("[new b] ORACLE: OpenTaxSolver reports IT-201 line 39 rounded to one decimal ({one:,.1f}; the worksheet gives "
                "{ex:,.4f}), and the half-up whole-dollar rounding of that tenth goes up; IT-203-I 'Entering whole dollar amounts': 'Drop "
                "amounts that are less than 50 cents', so the official value is {off:,} (research 24, row 7)")


def _salt_rule(r):
    ctx = SC.TCTX.get((r["year"], r["id"])); st = r["status"]
    if not ctx: return None
    if r["left"] == "PE":
        p = (ctx["pe_nj"].get("itm") or ctx["pe_nj"].get("free") or {})
        agi = p.get("adjusted_gross_income")
        if isinstance(agi, float) and r["left_value"] == SC.rhu(min(r["right_value"], max(0, agi))) and not p.get("taxable_income"):
            return PE_SALT_AGI
    l5d = ctx["engine_inputs"]["salt"] + ctx["derived"]["ptax_fed"]; y = r["year"]
    if r["left"] == "TC" and r["left_value"] == 0 and r["right_value"] > 0:
        tci = ctx["tc"].get("itm") or ctx["tc"].get("free") or {}
        if tci.get("c00100") == 0.0 and tci.get("c18300") == 0.0 and tci.get("c04800") == 0.0:
            return TC_ZERO_AGI
    if r["left"] == "TC" and st == "separate":
        tc = ctx["tc"].get("itm") or {}
        agi = tc.get("c00100") or 0; half = SC.SALT_L1[y] / 2; th = SC.SALT_TH[y] / 2
        if r["left_value"] == SC.rhu(min(l5d, max(half - 0.3 * max(0, agi - th), 5000))): return TC_MFS_SALT
    if r["left"] == "OTS" and st == "separate" and r["left_value"] == SC.rhu(min(l5d, SC.SALT_L1[y] / 2)): return OTS_MFS_SALT
    return None


def _l26_rule(r):
    ctx = SC.TCTX.get((r["year"], r["id"]))
    if not ctx or r["left"] != "PE": return None
    dv, pp = ctx["derived"], ctx["person"]
    if dv["forfeited"] > 0: return PE_L26_FORFEIT
    if r["status"] == "separate" and dv["line16"] == 0 and pp["dc"] > 0: return PE_L26_PART3
    if r["status"] == "separate" and dv.get("other_box1") is not None and dv["other_box1"] < pp["box1"] and r["left_value"] < r["right_value"]:
        return PE_L26_OWN
    return None


def x_in(r, lo, hi):
    return r.get("income") is not None and lo <= r["income"] < hi


def _same(idx, r, line, left, right):
    return idx.get((r["year"], r["id"], line, left, right))


TOOL_FORMULA = ("ORACLE: known bug 1 (file 06), same cause as in the joint results: {t} computes this tax with the rate schedule "
                "on the exact income instead of the official table row; it equals that formula value ({f})")


def _official(idx, r, tool):
    """The tool's own row against the official table for the same return and line (any mode tag)."""
    base, val = r["line"].split(" [")[0], r["left_value"] if tool == r["left"] else r["right_value"]
    cands = [o for k, o in idx.items() if k[0] == r["year"] and k[1] == r["id"] and k[2].split(" [")[0] == base and k[3] == tool
             and k[4].startswith("Official") and (k[2] == r["line"] or o["left_value"] == val)]
    return cands[0] if cands else None


def diagnose_tool(r, idx):
    """Tool vs tool / tool vs official table rows (no engine)."""
    L, R, lv, fv = r["left"], r["right"], r["left_value"], r.get("formula_value")
    base = r["line"].split(" [")[0]
    if (L, R) == ("PE", "OTS") and base in ("nj_property_deduction", "nj_taxable_income", "nj_tax_before_credits"):
        pd_ = next((o for k, o in idx.items() if k[0] == r["year"] and k[1] == r["id"] and k[2].startswith("nj_property_deduction")
                    and k[3:] == ("PE", "OTS") and not o["match"] and o["left_value"] > 0 and o["right_value"] == 0), None)
        if pd_ is not None:
            return PEWI if base == "nj_property_deduction" else "CONSEQ: NJ property tax deduction differs: " + PEWI
    if R.startswith("Official NY household"):
        ctx = SC.TCTX.get((r["year"], r["id"]))
        size = 1 + len(ctx["deps"]) if ctx else 1
        if L == "OTS" and r["status"] == "separate" and ctx:
            own = SC.rhu(((ctx.get("ots") or {}).get("ny") or {}).get("L19") or 0)
            if lv == SC.rhu(SC.ots_hh_credit(own, "separate", size)):
                return ("ORACLE: OTS computes the separate household credit from this return's own federal AGI and its own household "
                        "size, with its own half amounts (ots_2024_NY_IT201.cpp lines 1562-1571: 'L[19] < 5000.0 ... 45.0 + 8.0 * "
                        "(Exemptions-1)'); IT-203-I Table 3 uses both spouses' AGI and both returns' dependents (Note 4). tenforty "
                        "has no input for the other return")
        if L == "OTS" and lv == SC.ots_hh_credit(r["income"], r["status"], size):
            return ("ORACLE: OTS household credit table (ots_2024_NY_IT201.cpp lines 1541-1571; the 2025 source is not shipped with "
                    "tenforty) tests 'L[19] < edge' where the table says 'over ... but not over', so at an exact edge it takes the next row"
                    + ("" if r["income"] in (5000, 6000, 7000, 20000, 22000, 25000, 28000, 32000) else
                       f"; at AGI {r['income']:,} its per-person step differs from the printed table column"))
        if L == "PE" and ctx:
            pny = SC.pick_mode(ctx, "pe_ny", "std") or {}
            tax = SC.rhu((pny.get("ny_main_income_tax") or 0) + (pny.get("ny_supplemental_tax") or 0))
            if lv == min(r["right_value"], tax):
                return ("[new c] MODEL: PE reports the household credit after its non-refundable cap (ny_household_credit.py uses "
                        f"applied_state_non_refundable_credit): the tax before credits is {tax:,}, below the table amount. The tax after "
                        "credits is the same")
        return None
    if R.startswith("Hand SALT"): return _salt_rule(r)
    if R.startswith("Hand Form 2441"): return _l26_rule(r)
    if R.startswith("Official"):
        ctx0 = SC.TCTX.get((r["year"], r["id"])) or {}
        if r["line"].startswith("fed_regular_tax") and abs(r["diff"]) <= 1:
            key, ti_k = ("pe_nj", "taxable_income") if L == "PE" else ("tc", "c04800")
            raws = [m.get(ti_k) for m in (ctx0.get(key) or {}).values() if isinstance(m.get(ti_k), float)]
            if raws and any(abs(t - round(t)) > 0.004 for t in raws):
                return (f"[new c] MODEL: rounding. {L} keeps taxable income in cents ({raws[0]:,.2f}, after the 2026 itemized limitation "
                        "or a cents input); line 15 is whole dollars (spec: General rounding rules), and the official worksheet on it gives "
                        f"{r['right_value']:,}")
        if fv is not None and lv == fv: return TOOL_FORMULA.format(t=L, f=fv)
        if fv is not None and L == "PE" and r["line"].startswith("ny_") and abs(lv - fv) <= 2: return PE_NY_CENTS
        if L == "PE" and r["line"].startswith("ny_tax") and r.get("income") in (215400, 269300) and lv > r["right_value"]:
            return PE_NY_EDGE.format(x=r["income"])
        x = r.get("income")
        if L == "OTS" and r["line"].startswith("nj_") and x is not None and 0 < x < 100000 and lv == SC.ots_nj_table(x, r["status"]):
            why = []
            if x % 50 == 0: why.append(f"known bug 2 (file 06): at an exact $50 multiple (taxable {x:,}) it takes the band below")
            if r["status"] in ("hoh", "joint") and 70000 <= x < 80000:
                why.append("in 70,000-80,000 it uses the schedule's 1,154.50 subtraction where the official table rows equal "
                           "round(midpoint x 3.5% - 1,155) (same cause as the joint OTS rows)")
            return ("ORACLE: OTS computes the NJ table from the rate formula at the band midpoint (ots_2024_NJ_1040.cpp TaxRateFunction, "
                    "'k = (income - 0.000001) / x'); " + "; ".join(why or ["midpoint formula"]))
        if fv is not None and x is not None and r["line"].startswith("nj_") and lv == fv - 1:
            raw = SC.nj_sched_raw(x, r["status"])
            if abs(raw - math.floor(raw) - 0.5) < 1e-6:
                return TOOL_FORMULA.format(t=L, f=fv) + (f"; the formula gives exactly {raw:,.2f} and {L}'s floating-point result falls "
                                                         "just below it, so it rounds down")
        if L == "OTS" and r["line"].startswith("ny_tax") and x is not None and r.get("agi") is not None and 107650 < r["agi"] < 157650:
            col = "hoh" if r["status"] == "hoh" else "single"
            if x <= SC.NY_FIRST[col]:
                s_ = SC.ny_sched(x, col); exact = s_ + (x * .06 - s_) * round((r["agi"] - 107650) / 50000, 4)
                if lv == SC.rhu(round(exact, 1)) and lv != SC.rhu(exact):
                    return OTS_NY_TENTH.format(ex=exact, one=round(exact, 1), off=SC.rhu(exact))
        if L == "OTS" and r["line"].startswith("ny_") and x is not None and r.get("agi") is not None and x >= 65000:
            mid = (x // 50) * 50 + 25
            if lv == SC.ny2025_base(mid, r["agi"], r["status"], formula=True):
                zone = "rate-schedule zone (NY AGI <= 107,650, taxable >= 65,000)" if r["agi"] <= 107650 else \
                       f"tax computation worksheet zone (NY AGI {r['agi']:,} > 107,650; same midpoint rule, seen here first)"
                return ("ORACLE: known bug 3 (file 06): OTS applies table-style rounding (the tax at the $50-band midpoint "
                        f"{mid:,}) in the {zone}; the IT-203-I schedule on the exact taxable income gives the official value")
        return None
    base = r["line"].split(" [")[0]; tag = r["line"][len(base):]
    if base == "fed_care_credit" and L == "PE" and R == "TC" and r["status"] == "separate" and lv == 0 and r["right_value"] > 0:
        return TC_MFS_CARE
    if base == "fed_total_tax" and L == "PE" and R == "TC":
        parts = [("fed_regular_tax", 1), ("fed_amt", 1), ("fed_niit", 1), ("fed_addl_medicare", 1), ("fed_care_credit", -1),
                 ("fed_ctc_nonrefundable", -1), ("fed_actc", -1), ("fed_eitc", -1)]
        exp, causes, worst = 0, [], "a"
        for ln, sg in parts:
            o = idx.get((r["year"], r["id"], ln + tag, "PE", "TC"))
            if o and not o["match"]:
                exp += sg * o["diff"]; causes.append(ln); k = o.get("class") or klass(o.get("diagnosis", "")) or "d"
                if RANK[k] > RANK[worst]: worst = k
        if causes and abs(r["diff"] - exp) <= 2 and worst != "d":
            return f"CONSEQ: the same tools' component lines differ ({', '.join(causes)}; sum {exp}){TAG[worst]}"
    hand = lambda tool, ln: next((o for k, o in idx.items() if k[0] == r["year"] and k[1] == r["id"] and k[3] == tool
                                  and k[2].split(" [")[0] == ln and k[4].startswith("Hand")), None)
    def bad(o): return o is not None and not o["match"] and o.get("diagnosis") not in (None, "", "UNDIAGNOSED")
    ctx = SC.TCTX.get((r["year"], r["id"]))
    if base == "fed_care_credit" and L == "PE" and R == "TC" and ctx:
        if ctx["person"]["dc"] > 0:
            return "MODEL: TC has no dependent care benefit (FSA) input, so it skips Form 2441 Part III line 31; PE agrees with the engine"
        if 0 < r["right_value"] - lv <= 0.01 * min(ctx["derived"]["line16"], 6000) + 1: return TC_EXACT.replace("the 2026 childcare", "the childcare")
    if base == "fed_amt" and L == "PE" and R == "TC" and ctx:
        tcv = SC.pick_mode(ctx, "tc", "itm") or {}
        red = (tcv.get("c21060") or 0) - (tcv.get("c04470") or 0)
        for rate in (0.26, 0.28):
            if red > 0 and abs(r["diff"] + rate * red) <= 1:
                return TC_AMT68.format(red=red, rate=f"{rate:.0%}")
    if base in ("fed_actc", "fed_eitc", "fed_amt", "fed_ctc_nonrefundable") and L == "PE" and R == "TC":
        c = _same(idx, r, "fed_care_credit" + tag, "PE", "TC")
        if base == "fed_ctc_nonrefundable" and bad(c): return "CONSEQ: TC care credit differs (" + c["diagnosis"][:60] + "...), which changes the tax left for the child tax credit (Schedule 8812 line 13)"
        if base == "fed_actc" and bad(c): return "CONSEQ: TC care credit differs (" + c["diagnosis"][:60] + "...), which moves the Schedule 8812 tax-liability limit"
    if base.startswith("ny_") and L == "PE":
        h = hand("PE", "fed_form2441_line26")
        if bad(h) and (base != "ny_taxable_income" or abs(r["diff"] - h["diff"]) <= 1):
            return "CONSEQ: PE federal AGI (NY starts from it) includes its Form 2441 line 26: " + h["diagnosis"]
    if base == "fed_agi":
        h = hand("PE", "fed_form2441_line26")
        if bad(h) and L == "PE" and abs(r["diff"] - h["diff"]) <= 1: return "CONSEQ: PE Form 2441 line 26 differs: " + h["diagnosis"]
    if base == "fed_salt_deduction":
        hs = [h for h in (hand(L, "fed_salt_deduction"), hand(R, "fed_salt_deduction")) if h is not None and not h["match"]]
        if hs and all(bad(h) for h in hs): return "CONSEQ: " + "; ".join(f"{h['left']} SALT vs hand: {h['diagnosis']}" for h in hs)
    if base == "fed_taxable_income" and ("[itm]" in r["line"] or R == "OTS"):
        hs = [h for h in (hand(L, "fed_salt_deduction"), hand(R, "fed_salt_deduction")) if h is not None]
        if hs and any(not h["match"] for h in hs) and all(h["match"] or bad(h) for h in hs):
            sl = {h["left"]: h["left_value"] for h in hs}
            if L in sl and R in sl and abs(r["diff"] + (sl[L] - sl[R])) <= 1:
                return "CONSEQ: Schedule A line 5e differs: " + next(h["diagnosis"] for h in hs if not h["match"])
    if base in ("fed_taxable_income", "fed_regular_tax", "fed_amt", "fed_actc", "fed_eitc", "fed_care_credit", "fed_niit"):
        ups = [o for ln in ("fed_agi", "fed_salt_deduction", "fed_taxable_income") if ln != base
               for o in [_same(idx, r, ln + tag, L, R)] if o is not None and not o["match"]]
        if base != "fed_taxable_income":
            ups = [o for o in ups if o["line"].startswith(("fed_agi", "fed_taxable_income"))]
        if ups and all(bad(o) for o in ups) and not (base == "fed_regular_tax" and _official(idx, r, L) and not _official(idx, r, L)["match"]
                                                      and _official(idx, r, L)["diagnosis"] == "UNDIAGNOSED"):
            return "CONSEQ: upstream lines differ (" + ", ".join(o["line"] for o in ups) + "): " + ups[0]["diagnosis"]
    ctx = SC.TCTX.get((r["year"], r["id"]))
    if base == "fed_ctc_nonrefundable" and L == "PE" and R == "TC" and 0 < r["right_value"] - lv < 50:
        return ("[new b] ORACLE: TC runs with exact=0, so the Schedule 8812 phase-out uses the exact excess AGI instead of rounding it up "
                "to the next $1,000 (calcfunctions.py ChildDepTaxCredit: 'if exact == 1: excess = 1000. * math.ceil(excess / 1000.)'); PE "
                "rounds up as the form does (line 9)")
    if base == "fed_total_tax" and L == "PE" and R == "TC" and ctx and ctx["person"]["k401"] > 0 and r["diff"] < 0:
        comps = [o for k, o in idx.items() if k[0] == r["year"] and k[1] == r["id"] and k[3:] == ("PE", "TC") and k[2].endswith(tag)
                 and k[2] != r["line"] and k[2].startswith("fed_")]
        if comps and all(o["match"] for o in comps):
            return ("[new b] MODEL: PE gives the saver's credit (Form 8880) on the 401(k) deferral (policyengine_us variables "
                    "gov/irs/credits/retirement_savings); TC takes that credit only as an input (e07240, calcfunctions.py "
                    "'c07240 = min(max(0., e07240 ...), avail)'), which the harness leaves at 0. Every component line agrees")
    if base.startswith("federal pair choice"):
        tots = [o for k, o in idx.items() if k[0] == r["year"] and k[1].startswith(r["id"] + "#") and k[2].startswith("fed_total_tax")
                and k[3:] == ("PE", "TC") and not o["match"]]
        if tots and all(bad(o) for o in tots):
            return "CONSEQ: the forced-mode totals differ by diagnosed causes (" + "; ".join(f"{o['id']} {o['line']}: {o['diagnosis'][:80]}" for o in tots) + ")"
    if base in ("fed_taxable_income", "fed_regular_tax", "fed_total_tax") and abs(r["diff"]) <= 1 and ctx:
        raws = [m.get(k_) for tl, k_ in (("pe_nj", "taxable_income"), ("tc", "c04800")) for m in (ctx.get(tl) or {}).values()
                if isinstance(m.get(k_), float)]
        if any(abs(t - round(t)) > 0.004 for t in raws):
            return ("[new c] MODEL: rounding. The tools keep taxable income in cents after the 2026 itemized limitation and round "
                    "differently; a $1 difference")
    if base in ("fed_taxable_income", "fed_regular_tax") and L == "PE" and R == "OTS" and ctx:
        p = SC.pick_mode(ctx, "pe_nj", "std") or {}
        if (p.get("alternative_minimum_tax") or 0) > 0 and 0 < (p.get("itemized_taxable_income_deductions") or 0) < (p.get("standard_deduction") or 0) \
                or ((p.get("alternative_minimum_tax") or 0) > 0 and r["diff"] > 0 and base == "fed_taxable_income"):
            return ELECT
        up = _same(idx, r, "fed_taxable_income", "PE", "OTS")
        if base == "fed_regular_tax" and bad(up): return "CONSEQ: " + up["diagnosis"]
    if base == "nj_taxable_income" and L == "PE" and R == "OTS" and ctx:
        med = (SC.pick_mode(ctx, "pe_nj", "std") or {}).get("nj_medical_expense_deduction") or 0
        if med and abs(r["diff"] + med) <= 1: return MED
        if r.get("left_value") is not None:
            pnj = SC.pick_mode(ctx, "pe_nj", "std") or {}
            thr = 10000 if r["status"] in ("single", "separate") else 20000
            if (pnj.get("nj_agi") or 0) <= thr and (pnj.get("nj_property_tax_deduction") or 0) == 0:
                return NJ_PROP_LOW
    if base == "nj_property_deduction" and L == "PE" and R == "OTS" and ctx:
        pnj = SC.pick_mode(ctx, "pe_nj", "std") or {}
        thr = 10000 if r["status"] in ("single", "separate") else 20000
        if (pnj.get("nj_agi") or 0) <= thr and lv == 0: return NJ_PROP_LOW
    if base == "nj_tax_before_credits" and L == "PE" and R == "OTS":
        up = _same(idx, r, "nj_taxable_income", "PE", "OTS")
        if bad(up): return "CONSEQ: NJ taxable income differs: " + up["diagnosis"]
    if base in ("ny_deduction", "ny_taxable_income", "ny_tax_before_credits") and L == "PE" and R == "OTS" and ctx:
        ony = (ctx.get("ots") or {}).get("ny") or {}
        agi = ony.get("L19") or 0; st = r["status"]
        if agi > IT196_TH_ST[st] and base != "ny_tax_before_credits": return OTS_NOCMP.replace("$408,850", f"${IT196_TH_ST[st]:,} ({st})")
        if OTS_DEDTHRESH[st] < agi <= IT196_TH_ST[st] and base != "ny_tax_before_credits":
            t = OTS_IT196_ST.format(st=st, ots=f"{OTS_DEDTHRESH[st]:,}", off=f"{IT196_TH_ST[st]:,}", agi=f"{agi:,.0f}")
            return t if base == "ny_deduction" else "CONSEQ: " + t
        if base == "ny_tax_before_credits":
            up = _same(idx, r, "ny_taxable_income", "PE", "OTS")
            if bad(up): return "CONSEQ: " + up["diagnosis"]
    if base == "ny_household_credit" and L == "PE" and R == "OTS":
        a = next((o for k, o in idx.items() if k[:4] == (r["year"], r["id"], base, "PE") and k[4].startswith("Official")), None)
        b = next((o for k, o in idx.items() if k[:4] == (r["year"], r["id"], base, "OTS") and k[4].startswith("Official")), None)
        bads = [o for o in (a, b) if o and not o["match"]]
        if bads and all(bad(o) for o in bads): return "CONSEQ: " + "; ".join(f"{o['left']} vs table: {o['diagnosis'][:120]}" for o in bads)
    if base == "nj_tax_before_credits" and L == "PE" and R == "OTS" and r["right_value"] == 0:
        b = _official(idx, r, "OTS")
        if b and b["match"] and b["right_value"] == 0 and b.get("formula_value") == 0:
            return NJ_THR_PE.replace("the engine puts 0", "OTS (and the official rule) put 0")
    if r["line"].split(" [")[0] in ("fed_regular_tax", "nj_tax_before_credits", "ny_tax_before_credits"):
        a, b = _official(idx, r, L), _official(idx, r, R)
        if a and b and (a["match"] or a["diagnosis"] != "UNDIAGNOSED") and (b["match"] or b["diagnosis"] != "UNDIAGNOSED") \
                and not (a["match"] and b["match"]):
            bad = [x for x in (a, b) if not x["match"]]
            return "CONSEQ: " + "; ".join(f"{x['left']} vs official: {x['diagnosis']}" for x in bad)
    return None


TOOLIDX = {}


def _toolname(orc):
    return "PE" if orc.startswith("PE") else "TC" if orc.startswith("TC") else "OTS" if orc.startswith("OTS") else None


def from_tool_rows(r):
    """Engine vs tool X on a line where the tool rows already show X off the official table / hand worksheet (engine equal to
    that official value), or X off another tool that equals the engine, with a stated cause."""
    tool = _toolname(r["oracle"])
    if not tool: return None
    y, rid, line = r["year"], r["id"], r["line"]
    cands = [o for k, o in TOOLIDX.items() if k[0] == y and k[1] == rid and k[2].split(" [")[0] == line and not o["match"]
             and o["class"] in ("a", "b", "c")]
    for o in cands:
        if o["left"] == tool and o["right"].startswith(("Official", "Hand")) and o["left_value"] == r["oracle_value"] \
                and o["right_value"] == r["engine"]:
            return f"ORACLE: {tool} is off the {o['right']} here, which the engine equals: " + o["diagnosis"]
    for o in cands:
        if tool in (o["left"], o["right"]) and not o["right"].startswith(("Official", "Hand")):
            mine, other = (o["left_value"], o["right_value"]) if o["left"] == tool else (o["right_value"], o["left_value"])
            if mine == r["oracle_value"] and other == r["engine"]:
                oname = o["right"] if o["left"] == tool else o["left"]
                return f"CONSEQ: {tool} differs from {oname}, which equals the engine, for a stated cause: " + o["diagnosis"]
    return None


def diagnose_tool_rows(rows):
    idx = {(r["year"], r["id"], r["line"], r["left"], r["right"]): r for r in rows}
    homes = [r for r in rows if r.get("home", "NJ") != "NJ"]
    rows = [r for r in rows if r.get("home", "NJ") == "NJ"]
    import home_diagnoses as HD
    for r in homes:
        if r["match"]: r["diagnosis"] = ""; r["class"] = ""; continue
        r["diagnosis"], r["class"] = "UNDIAGNOSED", "d"
    for _pass in range(2):
        for r in sorted(homes, key=lambda r: not r["right"].startswith("Official")):
            if r["match"] or r["class"] != "d": continue
            res = HD.diagnose_home_tool(r, idx)
            if res: r["diagnosis"], r["class"] = res
    for r in rows:   # official-table rows first, then tool-vs-tool rows that read them
        if r["match"]: r["diagnosis"] = ""; r["class"] = ""; continue
        r["diagnosis"] = "UNDIAGNOSED"
        if r["right"].startswith(("Official", "Hand")): r["diagnosis"] = diagnose_tool(r, idx) or "UNDIAGNOSED"
    order = ["fed_agi", "fed_salt_deduction", "fed_taxable_income"]
    key = lambda r: order.index(r["line"].split(" [")[0]) if r["line"].split(" [")[0] in order else len(order)
    for r in sorted(rows, key=key):
        if r["match"]: continue
        if not r["right"].startswith(("Official", "Hand")) and "total" not in r["line"] and "pair choice" not in r["line"]:
            r["diagnosis"] = diagnose_tool(r, idx) or "UNDIAGNOSED"
        r["class"] = klass(r["diagnosis"])
    for key_ in ("total", "pair choice"):   # totals after their components, pair choices after the totals
        for r in rows:
            if r["match"] or key_ not in r["line"]: continue
            r["diagnosis"] = diagnose_tool(r, idx) or "UNDIAGNOSED"; r["class"] = klass(r["diagnosis"])
    TOOLIDX.clear(); TOOLIDX.update(idx)


