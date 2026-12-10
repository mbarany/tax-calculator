"""Run every scenario through the external oracles.
usage: run_oracles.py YEAR [IDS...] [--status S[,S...]] [--chunk I/N] [--refresh] [--rerun] [--homes]
  --homes: only the home households (New York State, New York City, Yonkers, New Jersey with a Yonkers job; scenarios.py
  home_rows) -> out/homes_<YEAR>[.part<I>of<N>].json; every other mode skips them.
  joint households -> out/oracles_<YEAR>.json (unchanged layout); single, hoh, separate -> out/oracles_<YEAR>_<status>.json
  (--chunk I/N writes out/oracles_<YEAR>_<status>.part<I>of<N>.json; compare.py reads every part).
  --rerun with IDS: rerun those new-status households in place inside the existing part files.
  --refresh: rerun only the new-status households whose engine-derived inputs (below) differ from the current
  out/engine_<YEAR>.json, in place.
Oracles:
  PolicyEngine-US (local package): federal, payroll, NJ resident tax (state NJ), NY resident-basis tax (state NY).
  PSL Tax-Calculator: federal.
  OpenTaxSolver 2025 via tenforty.core.evaluate_form raw form lines: federal 1040 + Schedule A, NJ-1040 incl.
  Schedule NJ-COJ and Worksheet I, NY IT-201 (resident basis = IT-203 line 38). 2025 only (tenforty has no 2026).
Payroll HSA (spec: Wage definitions): PE gets health_savings_account_payroll_contributions (its pre_tax_contributions and
fica_pre_tax_contributions lists take it out of federal and FICA wages; nj_wages = employment_income - 401(k) keeps it in
NJ wages). TC and OTS get box 1 wages net of the HSA; OTS NJ line 15 keeps it.
Inputs that no oracle can derive (they depend on the NY nonresident return no oracle models) are taken from the
engine output and listed in the README: Schedule A line 5a (state income tax paid + state payroll contributions, its
formula is re-checked independently in compare.py), the NY allocated tax used as NJ-COJ box 9a, and (joint only) Form
2441 line 26 taxable dependent care benefits added to the OTS line 1a wages. For single, hoh and separate, line 26 and
the whole separate-return split (draft spec sections 2 and 3: allocation shares, default claimant, childcare return,
Form 2441 Part III per return) are derived here from the inputs, independently of the engine. When the engine has no
result for a status yet, Schedule A line 5a and box 9a are provisional zeros (recorded as source "provisional"); such
rows are only used for tool-vs-tool and tool-vs-official-table checks until --refresh reruns them."""
import json, math, os, sys, warnings
warnings.filterwarnings("ignore")
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get("ORACLE_OUT", os.path.join(HERE, "out"))   # another folder: e.g. a saved earlier run's inputs
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
OPTS = {a.split("=")[0]: (a.split("=", 1)[1] if "=" in a else True) for a in sys.argv[1:] if a.startswith("--")}
for i, a in enumerate(sys.argv):   # allow "--status single" and "--chunk 1/4" as two words
    if a in ("--status", "--chunk") and i + 1 < len(sys.argv):
        OPTS[a] = sys.argv[i + 1]
        if sys.argv[i + 1] in ARGS: ARGS.remove(sys.argv[i + 1])
YEAR = int(ARGS[0]); IDS = set(ARGS[1:])
SC = json.load(open(os.path.join(OUT, f"scenarios_{YEAR}.json")))
EN = {r["id"]: r for r in json.load(open(os.path.join(OUT, f"engine_{YEAR}.json")))} if os.path.exists(os.path.join(OUT, f"engine_{YEAR}.json")) else {}
from policyengine_us import Simulation
import pandas as pd, taxcalc as tc
from tenforty.core import evaluate_form

STATUS = lambda inp: inp.get("filingStatus", "joint")
WANT = set(str(OPTS.get("--status", "joint,single,hoh,separate")).split(","))


def household(inp):
    """Independent derivation of the form inputs from the scenario (SPEC wage definitions)."""
    sp = []
    for i, s in enumerate(inp["spouses"]):
        sal = s["salary"] if s["workState"] in ("NY", "NJ") else 0
        dc = inp["dcfsa"]["amount"] if inp["dcfsa"]["spouse"] == i else 0
        hsa = s.get("hsa", 0) if sal > 0 else 0   # scenarios stay inside the legal limits, so no clamp applies
        sp.append(dict(ws=s["workState"], salary=sal, k401=s["k401"], health=s["healthPremiums"], dc=dc, hsa=hsa,
                       age=56 if s.get("age55") is True else 40,
                       box1=sal - s["k401"] - s["healthPremiums"] - hsa - dc, njw=sal - s["k401"]))
    return sp


def pe(inp, state, salt):
    Y = str(YEAR); sp = household(inp)
    people = {}
    for name, s in zip(["you", "spouse"], sp):
        people[name] = {"age": {Y: s["age"]}, "employment_income": {Y: s["salary"]},
                        "health_savings_account_payroll_contributions": {Y: s["hsa"]},
                        "traditional_401k_contributions": {Y: s["k401"]},
                        "pre_tax_health_insurance_premiums": {Y: s["health"]},
                        "dependent_care_employer_benefits": {Y: s["dc"]}}
    people["you"].update({"taxable_interest_income": {Y: inp["interest"]}, "qualified_dividend_income": {Y: inp["qualDividends"]},
                          "non_qualified_dividend_income": {Y: inp["ordDividends"] - inp["qualDividends"]},
                          "long_term_capital_gains": {Y: inp["ltGains"]}, "short_term_capital_gains": {Y: inp["stGains"]},
                          "charitable_cash_donations": {Y: inp["donations"]}, "real_estate_taxes": {Y: inp["propertyTax"]},
                          "deductible_mortgage_interest": {Y: inp["mortgageInterest"]},
                          "pre_subsidy_childcare_expenses": {Y: inp["childcare"]}})
    m = ["you", "spouse"]
    for i, d in enumerate(inp["dependents"]):
        people[f"k{i}"] = {"age": {Y: d["age"]}, "is_full_time_student": {Y: bool(d["student"])},
                           "is_full_time_college_student": {Y: bool(d["student"])}}; m.append(f"k{i}")
    care_kids = any(d["age"] < 13 for d in inp["dependents"])
    tu = {"members": m, "state_and_local_sales_or_income_tax": {Y: salt},
          "dependent_care_assistance_qualified_expenses": {Y: inp["childcare"] if care_kids else 0}}
    if state == "NY":
        # PE 2.201.x applies IT-196 line 41 Worksheet 2 with A = state_withheld_income_tax (its own estimate unless given);
        # IT-196 line 5 is the same state income tax amount as Schedule A line 5a, so it gets the same input.
        tu["state_withheld_income_tax"] = {Y: salt}
    sit = {"people": people, "tax_units": {"tu": tu},
           "families": {"f": {"members": m}}, "spm_units": {"s": {"members": m}},
           "marital_units": {"mu": {"members": ["you", "spouse"]}}, "households": {"h": {"members": m, "state_name": {Y: state}}}}
    return pe_calc(sit, state, persons=2)


PE_NJ_VARS = ["adjusted_gross_income", "standard_deduction", "itemized_taxable_income_deductions", "tax_unit_itemizes", "taxable_income",
              "salt_deduction", "charitable_deduction", "regular_tax_before_credits", "alternative_minimum_tax", "income_tax_before_credits",
              "ctc", "non_refundable_ctc", "refundable_ctc", "ctc_tax_liability_after_preceding_credits", "cdcc", "capped_cdcc", "eitc",
              "net_investment_income_tax", "additional_medicare_tax", "taxable_dependent_care_benefits",
              "income_tax", "nj_income_tax",
              "nj_agi", "nj_total_exemptions", "nj_taxable_income_before_property_tax_deduction", "nj_property_tax_deduction",
              "nj_taxable_income", "nj_main_income_tax", "nj_property_tax_credit", "nj_ctc", "nj_eitc", "nj_cdcc"]
PE_NY_VARS = ["ny_agi", "ny_deductions", "ny_itemized_deductions", "ny_exemptions", "ny_taxable_income", "ny_main_income_tax",
              "ny_supplemental_tax", "ny_household_credit", "ny_eitc", "ny_cdcc"]


def pe_calc(sit, state, persons, extra_nj=(), extra_ny=()):
    sim = Simulation(situation=sit)
    out = {}
    def c(v, person=False):
        try:
            r = sim.calculate(v, YEAR)
            out[v] = [float(x) for x in r[:persons]] if person else float(r[0])
        except Exception as e:
            out[v] = f"ERR {type(e).__name__}: {e}"[:160]
    if state == "NJ":
        for v in PE_NJ_VARS + list(extra_nj): c(v)
        for v in ["employee_social_security_tax", "employee_medicare_tax", "irs_employment_income", "payroll_tax_gross_wages"]:
            c(v, person=True)
    else:
        for v in PE_NY_VARS + list(extra_ny): c(v)
    try: out["filing_status"] = str(sim.calculate("filing_status", YEAR, decode_enums=True)[0])
    except Exception as e: out["filing_status"] = f"ERR {e}"[:80]
    return out


def taxc(inp, salt):
    sp = household(inp); deps = inp["dependents"]
    ages = [d["age"] for d in deps]
    eic = sum(1 for d in deps if d["age"] < 19 or (d["student"] and d["age"] < 24))
    row = dict(RECID=1, MARS=2, XTOT=2 + len(deps), n24=sum(a < 17 for a in ages), nu18=sum(a < 18 for a in ages),
               nu13=sum(a < 13 for a in ages), nu06=sum(a < 6 for a in ages), f2441=sum(a < 13 for a in ages),
               n1820=sum(18 <= a <= 20 for a in ages), n21=2 + sum(a >= 21 for a in ages), EIC=min(3, eic),
               age_head=sp[0]["age"], age_spouse=sp[1]["age"], e00200=sp[0]["box1"] + sp[1]["box1"], e00200p=sp[0]["box1"], e00200s=sp[1]["box1"],
               pencon_p=sp[0]["k401"], pencon_s=sp[1]["k401"], e00300=inp["interest"], e00600=inp["ordDividends"],
               e00650=inp["qualDividends"], p22250=inp["stGains"], p23250=inp["ltGains"], e18400=salt, e18500=inp["propertyTax"],
               e19200=inp["mortgageInterest"], e19800=inp["donations"], e32800=inp["childcare"] if any(a < 13 for a in ages) else 0,
               FLPDYR=YEAR)
    return tc_calc(row, {})


TC_VARS = ["c00100", "standard", "c04470", "c21060", "c18300", "c19700", "c04800", "taxbc", "c09600", "c05800", "c07180", "c07220",
           "odc", "c11070", "eitc", "niit", "ptax_amc", "ptax_oasdi", "iitax"]


def tc_calc(row, reform):
    pol = tc.Policy()
    # TC models EITC / ACTC take-up with a random claiming probability; 9e99 = everyone claims (policy_current_law.json)
    pol.implement_reform({"eitc_claim_prob_scale": {YEAR: 9e99}, "actc_claim_prob_scale": {YEAR: 9e99}, **reform})
    calc = tc.Calculator(policy=pol, records=tc.Records(data=pd.DataFrame([row]), start_year=YEAR, gfactors=None, weights=None,
                                                                  adjust_ratios=None))
    calc.calc_all()
    out = {}
    for v in TC_VARS:
        try: out[v] = float(calc.array(v)[0])
        except Exception as e: out[v] = f"ERR {e}"[:120]
    return out


def ots(inp, salt, en):
    sp = household(inp); v = en["values"]; deps = inp["dependents"]
    # line 1a = W-2 box 1 derived from the inputs (net of 401(k), section 125, HSA, FSA) + Form 2441 line 26 (engine)
    fed = {"Status": "Married/Joint", "L1a": round(sp[0]["box1"] + sp[1]["box1"] + sum(w["taxableDcfsa"] for w in en["detail"]["wages"]))}
    if inp["interest"]: fed["L2b"] = inp["interest"]
    if inp["ordDividends"]: fed["L3b"] = inp["ordDividends"]
    if inp["qualDividends"]: fed["L3a"] = inp["qualDividends"]
    if inp["stGains"]: fed.update({"D1ad": inp["stGains"], "D1ae": 0})
    if inp["ltGains"]: fed.update({"D8ad": inp["ltGains"], "D8ae": 0})
    fed.update({"A5a": salt, "A5b": inp["propertyTax"], "A8a": inp["mortgageInterest"], "A11": inp["donations"]})
    out = {}
    nj_state = {"Status": "Married/Joint", "L10": len(deps), "L12": sum(1 for d in deps if d["student"] and d["age"] < 22),
                "L15": round(sp[0]["njw"] + sp[1]["njw"])}
    if inp["interest"]: nj_state["L16a"] = inp["interest"]
    if inp["ordDividends"]: nj_state["L17"] = inp["ordDividends"]
    if inp["stGains"] + inp["ltGains"]: nj_state["L19"] = inp["stGains"] + inp["ltGains"]
    if inp["propertyTax"]: nj_state.update({"L40a": inp["propertyTax"], "HomeOwner:": True})
    ny_cols = [s for s in sp if s["ws"] == "NY"]
    if ny_cols:
        # NJ-COJ line 1 (spec: General rounding rules), derived here from the inputs, box 9a = NY allocated tax (engine; hand-checked).
        coj1 = min(round(sum(s["box1"] for s in ny_cols)), round(sum(s["njw"] for s in ny_cols)))
        nj_state.update({"COJ1": coj1, "COJ9a": v["ny_tax"]})
        out["coj1_input"] = coj1
    return ots_calc(fed, nj_state, {"L36": len(deps)}, out)


OTS_FED = ["L1z", "L9", "L11", "L11a", "L11b", "L12", "L15", "L16", "A5d", "A5e", "A7", "A17", "Itemizing",
           "AMT_Form_6251_L11", "AMT_Form_6251_L7", "AMT_Form_6251_L10", "L17", "S2_1z", "S2_2", "S2_3"]
OTS_NJ = ["L13", "L27", "L29", "L38", "L39", "L41", "L42", "L43", "L44", "L45", "L56", "COJ_1", "COJ_2", "COJ_3",
          "COJ_6a", "COJ_7a", "COJ_8a", "COJ_9a", "I3a", "I3b", "I4", "H1", "H2"]
OTS_NY = ["L19", "L24", "L33", "L34", "L35", "L36", "L37", "L38", "L39", "L40", "IT196_5", "IT196_40", "IT196_41",
          "IT196_42", "IT196_45", "IT196_46", "IT196_47", "IT196_49", "Check_Item"]


def in_child(fn, *a):
    """Run fn in a forked child: some OpenTaxSolver programs call exit() inside the C code (seen on a single NJ-1040 with
    $6.5 million of wages), which would end this whole process. The child's exit becomes an exception here."""
    rd, wr = os.pipe(); pid = os.fork()
    if pid == 0:
        os.close(rd)
        try: data = json.dumps({"ok": fn(*a)})
        except Exception as e: data = json.dumps({"err": f"{type(e).__name__}: {e}"[:300]})
        with os.fdopen(wr, "wb") as f: f.write(data.encode())
        os._exit(0)
    os.close(wr)
    with os.fdopen(rd, "rb") as f: data = f.read()
    _, status = os.waitpid(pid, 0)
    if not data: raise RuntimeError(f"OpenTaxSolver ended the process (wait status {status}); no result")
    res = json.loads(data)
    if "err" in res: raise RuntimeError(res["err"])
    return res["ok"]


def ots_calc(fed, nj_state, ny_state, out):
    """Federal + NJ-1040 in one child process, IT-201 in another (the OTS NY program exits for a single filer with NY
    taxable income just over $5,000,000; seen at wages 5,008,177), so one failing program does not lose the other."""
    out.update(in_child(_ots_fed_nj, fed, nj_state))
    try: out["ny"] = in_child(_ots_ny, fed, ny_state)
    except Exception as e: out["ny_error"] = str(e)[:300]
    return out


def _ots_fed_nj(fed, nj_state):
    r = evaluate_form(YEAR, "US_1040", "NJ_1040", federal_form_values=fed, state_form_values=nj_state)
    f, s = r["federal"], r["state"]
    return {"fed": {k: f.get(k) for k in OTS_FED}, "nj": {k: s.get(k) for k in OTS_NJ}}


def _ots_ny(fed, ny_state):
    # IT196_41 (subtraction of the income taxes on IT-196 line 5) cannot be passed through tenforty, so the NY run gets
    # Schedule A line 5a = 0: IT-196 then has line 5 = 0 and line 41 = 0, which equals the true line 42 whenever the
    # federal AGI is at most the IT-196 line 40 threshold (no line 40 limitation). Above that the OTS NY itemized figure is not comparable.
    fed_ny = dict(fed); fed_ny.pop("A5a", None)
    r2 = evaluate_form(YEAR, "US_1040", "NY_IT201", federal_form_values=fed_ny, state_form_values=ny_state)
    s2 = r2["state"]
    return {k: s2.get(k) for k in OTS_NY}


# ------------------------------------------------------------------------------------------------------------------
# Single, head of household, married filing separately: one "return unit" per return (draft spec section 1 table).
DCAP = {2025: 5000, 2026: 7500}                       # Form 2441 line 21 (draft 14.1); separate: half
PE_STATUS = {"single": "SINGLE", "hoh": "HEAD_OF_HOUSEHOLD", "separate": "SEPARATE"}
OTS_STATUS = {"single": "Single", "hoh": "Head_of_House", "separate": "Married/Sep"}
TC_MARS = {"single": 1, "separate": 3, "hoh": 4}


def cents(x):   # half-up to the cent (draft section 3 Allocation)
    return math.floor(x * 100 + 0.5 + 1e-7) / 100


def share(inp, key):   # draft check 13: missing or not a number -> 0.5; outside 0..1 -> clamp
    v = (inp.get("allocation") or {}).get(key)
    if not isinstance(v, (int, float)) or isinstance(v, bool): return 0.5
    return min(1.0, max(0.0, float(v)))


def person(s, i, dc_spouse, inp):
    sal = s["salary"] if s["workState"] in ("NY", "NJ") else 0
    hsa = s.get("hsa", 0) if sal > 0 else 0
    fsa = s.get("healthFsa", 0) if sal > 0 else 0
    dc = inp["dcfsa"]["amount"] if dc_spouse == i else 0
    return dict(idx=i, ws=s["workState"], salary=sal, k401=s["k401"], health=s["healthPremiums"], fsa=fsa, hsa=hsa, dc=dc,
                age=56 if s.get("age55") is True else 40, box1=sal - s["k401"] - s["healthPremiums"] - fsa - hsa - dc,
                njw=sal - s["k401"])


def part3(dc, childcare_house, line16, line18, line19, cap):
    """Form 2441 Part III (draft section 6): line 14 forfeited = section 3 check 11 amount (household level)."""
    if dc <= 0: return 0.0, 0.0
    forfeited = max(0.0, dc - childcare_house)
    l15 = dc - forfeited; l17 = min(l15, line16); l20 = min(l17, line18, line19); l25 = min(l20, cap)
    return max(0.0, l15 - l25), forfeited


def units(inp):
    """Return units (independent of the engine): each dict has the person, dependents and the amounts on that return."""
    st = STATUS(inp); deps = inp["dependents"]
    has_u13 = lambda ds: any(d["age"] < 13 for d in ds)
    house_q = inp["childcare"] if has_u13(deps) else 0        # check 11: household qualified expenses
    if st in ("single", "hoh"):
        p = person(inp["spouses"][0], 0, 0, inp)               # dcfsa.spouse treated as 0
        l26, forf = part3(p["dc"], house_q, house_q, p["box1"], p["box1"], DCAP[YEAR])
        return [dict(i=0, status=st, p=p, other_box1=None, deps=list(deps), interest=inp["interest"], ordDiv=inp["ordDividends"],
                     qualDiv=inp["qualDividends"], st=inp["stGains"], lt=inp["ltGains"], don=inp["donations"],
                     ptax_fed=inp["propertyTax"], ptax_nj=inp["propertyTax"], mort=inp["mortgageInterest"],
                     childcare=inp["childcare"], line16=house_q, line26=l26, forfeited=forf)]
    # separate
    dsp = inp["dcfsa"]["spouse"] if inp["dcfsa"]["spouse"] in (0, 1) else 0
    ps = [person(inp["spouses"][i], i, dsp, inp) for i in (0, 1)]
    si, spt, smo, sdo = (share(inp, k) for k in ("investmentShareA", "propertyTaxShareA", "mortgageShareA", "donationShareA"))
    alloc = lambda x, s: (cents(x * s), cents(x * (1 - s)))
    inv = {k: alloc(inp[k], si) for k in ("interest", "ordDividends", "qualDividends", "stGains", "ltGains")}
    pre_agi = [round(ps[i]["box1"] + sum(inv[k][i] for k in ("interest", "ordDividends", "stGains", "ltGains"))) for i in (0, 1)]
    default_claimant = 0 if pre_agi[0] >= pre_agi[1] else 1
    claim = [d["claimedBy"] if d.get("claimedBy") in (0, 1) and not isinstance(d.get("claimedBy"), bool) else default_claimant for d in deps]
    rdeps = [[d for d, c in zip(deps, claim) if c == i] for i in (0, 1)]
    u13 = [sum(1 for d in rdeps[i] if d["age"] < 13) for i in (0, 1)]
    cc = (inp.get("allocation") or {}).get("childcareSpouse")
    if cc not in (0, 1) or isinstance(cc, bool): cc = 0 if u13[0] > u13[1] else 1 if u13[1] > u13[0] else dsp
    out = []
    l26s = [part3(ps[i]["dc"], house_q, inp["childcare"] if (i == cc and u13[i] > 0) else 0, ps[i]["box1"], ps[1 - i]["box1"],
                  DCAP[YEAR] / 2)[0] for i in (0, 1)]
    for i in (0, 1):
        line16 = inp["childcare"] if (i == cc and u13[i] > 0) else 0
        l26, forf = part3(ps[i]["dc"], house_q, line16, ps[i]["box1"], ps[1 - i]["box1"], DCAP[YEAR] / 2)
        pick = lambda pair: pair[i]
        out.append(dict(i=i, status="separate", p=ps[i], other_box1=ps[1 - i]["box1"], deps=rdeps[i],
                        interest=pick(inv["interest"]), ordDiv=pick(inv["ordDividends"]), qualDiv=pick(inv["qualDividends"]),
                        st=pick(inv["stGains"]), lt=pick(inv["ltGains"]), don=pick(alloc(inp["donations"], sdo)),
                        ptax_fed=pick(alloc(inp["propertyTax"], spt)), ptax_nj=round(inp["propertyTax"] / 2 + 1e-9) if inp["propertyTax"] else 0,
                        ptax_full=inp["propertyTax"], mort=pick(alloc(inp["mortgageInterest"], smo)),
                        childcare=inp["childcare"] if i == cc else 0, line16=line16, line26=l26, forfeited=forf,
                        claimant_default=default_claimant, childcare_spouse=cc, pre_agi=pre_agi,
                        # the other return's federal AGI and household size (NY household credit Table 3 uses both returns)
                        other_agi=round(pre_agi[1 - i] + l26s[1 - i]), other_size=1 + len(rdeps[1 - i])))
    return out


def eng_return(en, st, i):
    """The engine's values and detail for return i, or None when the engine has no result for this status yet."""
    if not en or "error" in en or en.get("filingStatus") != st: return None
    if st == "separate":
        try: return en["returns"][i]["values"], en["detail"]["returns"][i]
        except (KeyError, IndexError, TypeError): return None
    return en["values"], en["detail"]


def eng_inputs(en, st, u):
    r = eng_return(en, st, u["i"])
    if r is None: return {"salt": 0.0, "coj9a": 0.0, "source": "provisional"}
    v, d = r
    try: salt = float(d["stateIncomeTaxPaid"]["line5a"])
    except (KeyError, TypeError): salt = 0.0
    return {"salt": salt, "coj9a": float(v.get("ny_tax") or 0), "source": "engine"}


def pe_unit(u, state, salt, fed_mode=None, ny_mode=None, ptax=None):
    Y = str(YEAR); p = u["p"]
    you = {"age": {Y: p["age"]}, "employment_income": {Y: p["salary"]},
           "health_savings_account_payroll_contributions": {Y: p["hsa"]}, "traditional_401k_contributions": {Y: p["k401"]},
           # PE has no health FSA input; the section 125 premium input has the same wage treatment (out of federal and
           # FICA wages, kept in NJ wages), so the health FSA is added to it (README, input mapping)
           "pre_tax_health_insurance_premiums": {Y: p["health"] + p["fsa"]},
           "dependent_care_employer_benefits": {Y: p["dc"]},
           "taxable_interest_income": {Y: u["interest"]}, "qualified_dividend_income": {Y: u["qualDiv"]},
           "non_qualified_dividend_income": {Y: u["ordDiv"] - u["qualDiv"]}, "long_term_capital_gains": {Y: u["lt"]},
           "short_term_capital_gains": {Y: u["st"]}, "charitable_cash_donations": {Y: u["don"]},
           "real_estate_taxes": {Y: u["ptax_fed"] if ptax is None else ptax}, "deductible_mortgage_interest": {Y: u["mort"]},
           "pre_subsidy_childcare_expenses": {Y: u["childcare"]}}
    people = {"you": you}; m = ["you"]
    for i, d in enumerate(u["deps"]):
        # is_tax_unit_dependent set explicitly: without it PE makes an adult non-student dependent (age 19+) the spouse of
        # a one-filer tax unit (is_tax_unit_spouse True), dropping the other-dependent credit and the NJ exemption
        people[f"k{i}"] = {"age": {Y: d["age"]}, "is_full_time_student": {Y: bool(d["student"])},
                           "is_full_time_college_student": {Y: bool(d["student"])}, "is_tax_unit_dependent": {Y: True}}; m.append(f"k{i}")
    tu = {"members": m, "filing_status": {Y: PE_STATUS[u["status"]]}, "state_and_local_sales_or_income_tax": {Y: salt},
          "dependent_care_assistance_qualified_expenses": {Y: u["line16"]}}
    if state == "NY": tu["state_withheld_income_tax"] = {Y: salt}
    if u["status"] == "separate":
        # PE assumes the other spouse's separate return equals this one (spouse_separate_adjusted_gross_income.py, "Assume the
        # same characteristics"); the NY household credit Table 3 needs the real other return
        tu["spouse_separate_adjusted_gross_income"] = {Y: u["other_agi"]}
        tu["spouse_separate_tax_unit_size"] = {Y: u["other_size"]}
        tu["cohabitating_spouses"] = {Y: True}   # same main home all year (draft section 1)
    if fed_mode is not None:                     # separate pair rule: force both returns the same way
        tu["tax_unit_itemizes"] = {Y: fed_mode == "itm"}; tu["separate_filer_itemizes"] = {Y: fed_mode == "itm"}
    if ny_mode is not None:
        tu["ny_itemizes"] = {Y: ny_mode == "itm"}
    sit = {"people": people, "tax_units": {"tu": tu}, "families": {"f": {"members": m}}, "spm_units": {"s": {"members": m}},
           "households": {"h": {"members": m, "state_name": {Y: state}}}}
    return pe_calc(sit, state, persons=1, extra_nj=["nj_medical_expense_deduction", "cohabitating_spouses"],
                   extra_ny=["ny_itemizes", "adjusted_gross_income"])


def tc_unit(u, salt, fed_mode=None):
    p = u["p"]; ages = [d["age"] for d in u["deps"]]
    eic = sum(1 for d in u["deps"] if d["age"] < 19 or (d["student"] and d["age"] < 24))
    row = dict(RECID=1, MARS=TC_MARS[u["status"]], XTOT=1 + len(ages), n24=sum(a < 17 for a in ages), nu18=sum(a < 18 for a in ages),
               nu13=sum(a < 13 for a in ages), nu06=sum(a < 6 for a in ages), f2441=sum(a < 13 for a in ages),
               n1820=sum(18 <= a <= 20 for a in ages), n21=1 + sum(a >= 21 for a in ages), EIC=min(3, eic),
               age_head=p["age"], age_spouse=0, e00200=p["box1"] + u["line26"], e00200p=p["box1"] + u["line26"], e00200s=0,
               pencon_p=p["k401"], pencon_s=0, e00300=u["interest"], e00600=u["ordDiv"], e00650=u["qualDiv"], p22250=u["st"],
               p23250=u["lt"], e18400=salt, e18500=u["ptax_fed"], e19200=u["mort"], e19800=u["don"],
               e32800=u["line16"] if any(a < 13 for a in ages) else 0, FLPDYR=YEAR)
    reform = {}
    if u["status"] == "separate":
        # TC's EITC_sep_filers_elig (True from 2021) assumes the IRC 32(d)(2)(B) living-apart exception; these spouses
        # lived together all year (draft section 1), so the exception does not apply.
        reform["EITC_sep_filers_elig"] = {YEAR: False}
        if fed_mode == "itm": row["MIDR"] = 1          # spouse itemizes: standard deduction 0 (TC StdDed MIDR branch)
        if fed_mode == "std":                          # both take the standard deduction: no itemized amounts count
            reform.update({k: {YEAR: 1.0} for k in ("ID_RealEstate_hc", "ID_StateLocalTax_hc", "ID_InterestPaid_hc", "ID_Charity_hc")})
    return tc_calc(row, reform)


def ots_unit(u, salt, coj9a):
    p = u["p"]; st = OTS_STATUS[u["status"]]
    fed = {"Status": st, "L1a": round(p["box1"] + u["line26"])}
    if u["interest"]: fed["L2b"] = u["interest"]
    if u["ordDiv"]: fed["L3b"] = u["ordDiv"]
    if u["qualDiv"]: fed["L3a"] = u["qualDiv"]
    if u["st"]: fed.update({"D1ad": u["st"], "D1ae": 0})
    if u["lt"]: fed.update({"D8ad": u["lt"], "D8ae": 0})
    fed.update({"A5a": salt, "A5b": u["ptax_fed"], "A8a": u["mort"], "A11": u["don"]})
    nj_state = {"Status": st, "L10": len(u["deps"]), "L12": sum(1 for d in u["deps"] if d["student"] and d["age"] < 22),
                "L15": round(p["njw"])}
    if u["interest"]: nj_state["L16a"] = u["interest"]
    if u["ordDiv"]: nj_state["L17"] = u["ordDiv"]
    if u["st"] + u["lt"]: nj_state["L19"] = round(u["st"] + u["lt"])
    if u["ptax_nj"]: nj_state.update({"L40a": u["ptax_nj"], "HomeOwner:": True})
    out = {"fed_input": fed}
    if p["ws"] == "NY":
        coj1 = min(round(p["box1"] + u["line26"]), round(p["njw"]))   # draft section 5: NY column wage vs NJ wages of this return
        nj_state.update({"COJ1": coj1, "COJ9a": coj9a}); out["coj1_input"] = coj1
    # NY: Exemptions = people on the return, for the household credit (research 21, OTS input note)
    return ots_calc(fed, nj_state, {"L36": len(u["deps"]), "Exemptions": 1 + len(u["deps"])}, out)


def run_status_row(s):
    inp = s["input"]; st = STATUS(inp); en = EN.get(s["id"])
    us = units(inp)
    both_ny = st == "separate" and all(u["p"]["ws"] == "NY" for u in us)
    row = {"id": s["id"], "status": st, "returns": []}
    for u in us:
        ei = eng_inputs(en, st, u); salt = ei["salt"]
        r = {"i": u["i"], "engine_inputs": ei, "derived": {k: u[k] for k in ("line16", "line26", "forfeited", "ptax_fed", "ptax_nj", "mort", "don",
                                                                                 "interest", "ordDiv", "qualDiv", "st", "lt", "childcare")},
             "deps": u["deps"], "person": u["p"]}
        if st == "separate":
            r["derived"].update(other_box1=u["other_box1"], claimant_default=u["claimant_default"],
                                childcare_spouse=u["childcare_spouse"], pre_agi=u["pre_agi"], other_agi=u["other_agi"],
                                other_size=u["other_size"])
            r["pe_nj"] = {m: pe_unit(u, "NJ", salt, fed_mode=m) for m in ("std", "itm")}
            if u["ptax_full"] and abs(u["ptax_fed"] - u["ptax_full"]) > 0.005:
                # NJ property lines: PE halves real_estate_taxes for a cohabiting separate filer itself, so it gets the full amount here
                r["pe_njp"] = pe_unit(u, "NJ", salt, fed_mode="std", ptax=u["ptax_full"])
            if u["p"]["ws"] == "NY":
                r["pe_ny"] = {m: pe_unit(u, "NY", salt, ny_mode=m) for m in ("std", "itm")} if both_ny else {"free": pe_unit(u, "NY", salt)}
            r["tc"] = {m: tc_unit(u, salt, m) for m in ("std", "itm")}
        else:
            r["pe_nj"] = {"free": pe_unit(u, "NJ", salt)}
            if u["p"]["ws"] == "NY": r["pe_ny"] = {"free": pe_unit(u, "NY", salt)}
            r["tc"] = {"free": tc_unit(u, salt)}
        if YEAR == 2025:
            try: r["ots"] = ots_unit(u, salt, ei["coj9a"])
            except Exception as e: r["ots_error"] = f"{type(e).__name__}: {e}"[:300]
        row["returns"].append(r)
    return row


# ------------------------------------------------------------------------------------------------------------------
# Homes (docs/spec-new-york-residents-draft.md): New York State ("NY"), New York City ("NYC"), Yonkers homes, and New
# Jersey homes with a Yonkers job. Tool use follows research 21 section 6:
#   PE 2.201.4, state run at the home (state_name NY, in_nyc / in_yonkers, ny_yonkers_nonresident_earnings for Yonkers
#     workers living outside Yonkers): federal, IT-201 lines 33 to 40, Empire State child credit, NY care credit, NY EITC,
#     every NYC line, the Yonkers resident surcharge and (wages over 30,000) the Yonkers earnings tax of a NY resident.
#   TC: federal. OTS 2025 (tenforty): federal 1040, IT-201 lines 33 to 40, NYC lines 47 to 54, 69, 69a (private
#     _evaluate_form_typed for NYC_Resident, research 21 section 2b). No tool has IT-112-R, NJ-1040NR, Y-203 for a New
#     Jersey resident or NJ-COJ with Yonkers; for the NJ-home Yonkers households PE runs NJ (federal, NJ-1040 lines) and a
#     NY resident-basis run (IT-203 line 38 equivalent and Y-203 line 6 above 30,000 as a NY resident would owe it).
# Engine-derived input, as for the other households: Schedule A line 5a of the return (it holds IT-201, NYC, Yonkers
# and NJ-1040NR tax, none of which every tool computes); OTS NJ-COJ box 9a for a one-schedule NJ-home Yonkers return.
from tenforty.core import _evaluate_form_typed

PE_HOME_FED = ["adjusted_gross_income", "standard_deduction", "itemized_taxable_income_deductions", "tax_unit_itemizes", "taxable_income",
               "salt_deduction", "charitable_deduction", "regular_tax_before_credits", "alternative_minimum_tax", "ctc",
               "non_refundable_ctc", "refundable_ctc", "ctc_tax_liability_after_preceding_credits", "cdcc", "capped_cdcc", "eitc",
               "net_investment_income_tax", "additional_medicare_tax", "taxable_dependent_care_benefits", "income_tax"]
PE_HOME_NY = ["ny_agi", "ny_deductions", "ny_itemized_deductions", "ny_itemizes", "ny_exemptions", "ny_taxable_income",
              "ny_main_income_tax", "ny_supplemental_tax", "ny_income_tax_before_credits", "ny_household_credit", "ny_eitc",
              "ny_ctc", "ny_additional_ctc", "ny_cdcc", "ny_supplemental_eitc", "ny_real_property_tax_credit",
              "ny_college_tuition_credit", "ny_income_tax_before_refundable_credits", "ny_income_tax"]
PE_HOME_NYC = ["nyc_taxable_income", "nyc_income_tax_before_credits", "nyc_household_credit", "nyc_school_tax_credit_fixed_amount",
               "nyc_school_tax_credit_rate_reduction_amount", "nyc_school_tax_credit", "nyc_eitc", "nyc_cdcc",
               "nyc_income_tax_elimination_credit", "nyc_income_tax_before_refundable_credits", "nyc_income_tax", "ny_yonkers_income_tax"]


def home_units(inp):
    """Return units for a home household: joint = one unit with both people (Form 2441 Part III from the inputs);
    single / hoh / separate = units() above (draft section 3 split for separate)."""
    if STATUS(inp) != "joint": return units(inp)
    deps = inp["dependents"]; dsp = inp["dcfsa"]["spouse"] if inp["dcfsa"]["spouse"] in (0, 1) else 0
    ps = [person(inp["spouses"][i], i, dsp, inp) for i in (0, 1)]
    house_q = inp["childcare"] if any(d["age"] < 13 for d in deps) else 0
    l26, forf = part3(ps[dsp]["dc"], house_q, house_q, ps[0]["box1"], ps[1]["box1"], DCAP[YEAR])
    return [dict(i=0, status="joint", ps=ps, p=ps[0], deps=list(deps), interest=inp["interest"], ordDiv=inp["ordDividends"],
                 qualDiv=inp["qualDividends"], st=inp["stGains"], lt=inp["ltGains"], don=inp["donations"], ptax_fed=inp["propertyTax"],
                 ptax_nj=inp["propertyTax"], mort=inp["mortgageInterest"], childcare=inp["childcare"], line16=house_q, line26=l26,
                 forfeited=forf, dcsp=dsp)]


def unit_people(u):
    """People of a unit with their federal wages (box 1 + this person's Form 2441 line 26) and Yonkers flag."""
    ps = u.get("ps") or [u["p"]]
    out = []
    for p in ps:
        l26 = u["line26"] if (p["dc"] > 0) else 0.0
        out.append(dict(p, fedw=p["box1"] + l26))
    return out


def yonkers_flags(inp):
    return [s.get("workInYonkers") is True and s["workState"] == "NY" for s in inp["spouses"]]


def pe_home(u, inp, salt, state, home, fed_mode=None):
    Y = str(YEAR); ppl = unit_people(u); yk = yonkers_flags(inp)
    people, m = {}, []
    for k, p in enumerate(ppl):
        nm = ["you", "spouse"][k]; m.append(nm)
        people[nm] = {"age": {Y: p["age"]}, "employment_income": {Y: p["salary"]},
                      "health_savings_account_payroll_contributions": {Y: p["hsa"]}, "traditional_401k_contributions": {Y: p["k401"]},
                      "pre_tax_health_insurance_premiums": {Y: p["health"] + p["fsa"]}, "dependent_care_employer_benefits": {Y: p["dc"]}}
        if state == "NY" and home != "Yonkers" and yk[p["idx"]]:
            people[nm]["ny_yonkers_nonresident_earnings"] = {Y: p["fedw"]}   # Y-203 line 1: federal wages of the Yonkers job
    people["you"].update({"taxable_interest_income": {Y: u["interest"]}, "qualified_dividend_income": {Y: u["qualDiv"]},
                          "non_qualified_dividend_income": {Y: u["ordDiv"] - u["qualDiv"]}, "long_term_capital_gains": {Y: u["lt"]},
                          "short_term_capital_gains": {Y: u["st"]}, "charitable_cash_donations": {Y: u["don"]},
                          "real_estate_taxes": {Y: u["ptax_fed"]}, "deductible_mortgage_interest": {Y: u["mort"]},
                          "pre_subsidy_childcare_expenses": {Y: u["childcare"]}})
    for i, d in enumerate(u["deps"]):
        people[f"k{i}"] = {"age": {Y: d["age"]}, "is_full_time_student": {Y: bool(d["student"])},
                           "is_full_time_college_student": {Y: bool(d["student"])}, "is_tax_unit_dependent": {Y: True}}; m.append(f"k{i}")
    tu = {"members": m, "state_and_local_sales_or_income_tax": {Y: salt}, "dependent_care_assistance_qualified_expenses": {Y: u["line16"]}}
    if u["status"] != "joint": tu["filing_status"] = {Y: PE_STATUS[u["status"]]}
    if state == "NY": tu["state_withheld_income_tax"] = {Y: salt}
    if u["status"] == "separate":
        tu["spouse_separate_adjusted_gross_income"] = {Y: u["other_agi"]}
        tu["spouse_separate_tax_unit_size"] = {Y: u["other_size"]}
        tu["cohabitating_spouses"] = {Y: True}
    if fed_mode is not None:
        tu["tax_unit_itemizes"] = {Y: fed_mode == "itm"}; tu["separate_filer_itemizes"] = {Y: fed_mode == "itm"}
    hh = {"members": m, "state_name": {Y: state}}
    if state == "NY": hh.update({"in_nyc": {Y: home == "NYC"}, "in_yonkers": {Y: home == "Yonkers"}})
    sit = {"people": people, "tax_units": {"tu": tu}, "families": {"f": {"members": m}}, "spm_units": {"s": {"members": m}},
           "households": {"h": hh}}
    if len(ppl) == 2: sit["marital_units"] = {"mu": {"members": ["you", "spouse"]}}
    sim = Simulation(situation=sit)
    out = {}
    def c(v, per=False):
        try:
            r = sim.calculate(v, YEAR)
            out[v] = [float(x) for x in r[:len(ppl)]] if per else float(r[0])
        except Exception as e:
            out[v] = f"ERR {type(e).__name__}: {e}"[:160]
    vs = PE_HOME_FED + (PE_HOME_NY + PE_HOME_NYC if state == "NY" else PE_NJ_VARS[PE_NJ_VARS.index("nj_income_tax"):])
    for v in vs: c(v)
    for v in ("employee_social_security_tax", "employee_medicare_tax"): c(v, per=True)
    try: out["filing_status"] = str(sim.calculate("filing_status", YEAR, decode_enums=True)[0])
    except Exception as e: out["filing_status"] = f"ERR {e}"[:80]
    return out


def tc_home(u, salt, fed_mode=None):
    if u["status"] != "joint": return tc_unit(u, salt, fed_mode)
    ppl = unit_people(u); ages = [d["age"] for d in u["deps"]]
    eic = sum(1 for d in u["deps"] if d["age"] < 19 or (d["student"] and d["age"] < 24))
    row = dict(RECID=1, MARS=2, XTOT=2 + len(ages), n24=sum(a < 17 for a in ages), nu18=sum(a < 18 for a in ages),
               nu13=sum(a < 13 for a in ages), nu06=sum(a < 6 for a in ages), f2441=sum(a < 13 for a in ages),
               n1820=sum(18 <= a <= 20 for a in ages), n21=2 + sum(a >= 21 for a in ages), EIC=min(3, eic),
               age_head=ppl[0]["age"], age_spouse=ppl[1]["age"], e00200=ppl[0]["fedw"] + ppl[1]["fedw"], e00200p=ppl[0]["fedw"],
               e00200s=ppl[1]["fedw"], pencon_p=ppl[0]["k401"], pencon_s=ppl[1]["k401"], e00300=u["interest"], e00600=u["ordDiv"],
               e00650=u["qualDiv"], p22250=u["st"], p23250=u["lt"], e18400=salt, e18500=u["ptax_fed"], e19200=u["mort"],
               e19800=u["don"], e32800=u["line16"], FLPDYR=YEAR)
    return tc_calc(row, {})


OTS_HOME_NY = OTS_NY + ["L41", "L43", "L44", "L46", "L47", "L47a", "L48", "L49", "L52", "L54", "L55", "L56", "L58", "L61", "L62",
                        "L63", "L64", "L65", "L69", "L69a", "L70"]


def _ots_fed_only(fed):
    r = evaluate_form(YEAR, "US_1040", None, federal_form_values=fed)
    return {k: r["federal"].get(k) for k in OTS_FED}


def _ots_ny_home(fed, ny_state):
    fed_ny = dict(fed); fed_ny.pop("A5a", None)    # tenforty cannot pass IT-196 line 41 (see _ots_ny)
    r = _evaluate_form_typed(YEAR, "US_1040", "NY_IT201", fed_ny, ny_state, "raise", None)
    return {k: r["state"].get(k) for k in OTS_HOME_NY}


def ots_home(u, salt, home):
    ppl = unit_people(u); st = "Married/Joint" if u["status"] == "joint" else OTS_STATUS[u["status"]]
    fed = {"Status": st, "L1a": round(sum(p["fedw"] for p in ppl))}
    if u["interest"]: fed["L2b"] = u["interest"]
    if u["ordDiv"]: fed["L3b"] = u["ordDiv"]
    if u["qualDiv"]: fed["L3a"] = u["qualDiv"]
    if u["st"]: fed.update({"D1ad": u["st"], "D1ae": 0})
    if u["lt"]: fed.update({"D8ad": u["lt"], "D8ae": 0})
    fed.update({"A5a": salt, "A5b": u["ptax_fed"], "A8a": u["mort"], "A11": u["don"]})
    out = {"fed_input": fed}
    out["fed"] = in_child(_ots_fed_only, fed)
    ny = {"L36": len(u["deps"]), "Exemptions": len(ppl) + len(u["deps"])}
    if home == "NYC": ny["NYC_Resident"] = "yes"
    try: out["ny"] = in_child(_ots_ny_home, fed, ny)
    except Exception as e: out["ny_error"] = str(e)[:300]
    return out


def run_home_row(s):
    inp = s["input"]; st = STATUS(inp); home = inp.get("home", "NJ"); en = EN.get(s["id"])
    us = home_units(inp)
    row = {"id": s["id"], "status": st, "home": home, "returns": []}
    for u in us:
        ei = eng_inputs(en, st, u) if st != "joint" else (
            {"salt": float(en["detail"]["stateIncomeTaxPaid"]["line5a"]), "coj9a": float(en["values"].get("ny_tax") or 0), "source": "engine"}
            if en and "error" not in en else {"salt": 0.0, "coj9a": 0.0, "source": "provisional"})
        salt = ei["salt"]
        r = {"i": u["i"], "engine_inputs": ei, "deps": u["deps"], "people": unit_people(u), "person": u["p"],
             "derived": {k: u[k] for k in ("line16", "line26", "forfeited", "ptax_fed", "ptax_nj", "mort", "don", "interest", "ordDiv",
                                           "qualDiv", "st", "lt", "childcare")}}
        if st == "separate":
            r["derived"].update(other_box1=u["other_box1"], other_agi=u["other_agi"], other_size=u["other_size"])
        modes = ("std", "itm") if st == "separate" else (None,)
        key = lambda m: m or "free"
        if home in ("NY", "NYC", "Yonkers"):
            r["pe"] = {key(m): pe_home(u, inp, salt, "NY", home, m) for m in modes}
        else:
            r["pe"] = {key(m): pe_home(u, inp, salt, "NJ", home, m) for m in modes}
            if st == "separate" and inp["propertyTax"]:
                # NJ property lines: PE halves real_estate_taxes for a cohabiting separate filer itself, so it gets the full amount here
                r["pe_njp"] = pe_home(dict(u, ptax_fed=inp["propertyTax"]), inp, salt, "NJ", home, "std")
            if any(p["ws"] == "NY" for p in r["people"]):   # NY resident basis (IT-203 line 38 = IT-201 line 39) and Y-203 line 6 as a NY resident
                r["pe_nyres"] = {"free": pe_home(u, inp, salt, "NY", "NY", None)}
        r["tc"] = {key(m): tc_home(u, salt, m) for m in modes}
        if YEAR == 2025:
            try:
                if home in ("NY", "NYC", "Yonkers"): r["ots"] = ots_home(u, salt, home)
                else:   # New Jersey home: box 9a = New York + Yonkers tax when the engine files one NJ-COJ schedule (draft 9A)
                    rv, rd = (en["values"], en["detail"]) if st != "separate" else (en["returns"][u["i"]]["values"], en["detail"]["returns"][u["i"]])
                    scheds = (((rd.get("nj") or {}).get("propertyAndCoj") or {}).get("columnB") or {}).get("schedules") or []
                    yk = float(rv.get("yonkers_tax") or 0) if len(scheds) == 1 else 0.0
                    r["ots_coj9a"] = {"ny": float(rv.get("ny_tax") or 0), "yonkers": yk, "schedules": len(scheds)}
                    if st == "joint":
                        en2 = dict(en, values=dict(en["values"], ny_tax=float(en["values"].get("ny_tax") or 0) + yk))
                        r["ots"] = ots(inp, salt, en2)
                    else:
                        r["ots"] = ots_unit(u, salt, ei["coj9a"] + yk)
            except Exception as e: r["ots_error"] = f"{type(e).__name__}: {e}"[:300]
        row["returns"].append(r)
    return row


def stale(row, en):
    st = row["status"]
    for r in row["returns"]:
        u = {"i": r["i"]}
        new = eng_inputs(en, st, u)
        old = r["engine_inputs"]
        if new["source"] != old["source"] or abs(new["salt"] - old["salt"]) > 0.005 or abs(new["coj9a"] - old["coj9a"]) > 0.005: return True
    return False


ONLY_OTS = os.environ.get("ONLY_OTS") == "1"   # rerun only OpenTaxSolver into the existing out/oracles_<YEAR>.json (joint)
if ONLY_OTS:
    path = os.path.join(OUT, f"oracles_{YEAR}.json"); old = {r["id"]: r for r in json.load(open(path))}
    for s in SC:
        if STATUS(s["input"]) != "joint": continue
        row = old[s["id"]]; row.pop("ots", None); row.pop("ots_error", None)
        try: row["ots"] = ots(s["input"], row["salt_input"], EN[s["id"]])
        except Exception as e: row["ots_error"] = f"{type(e).__name__}: {e}"[:300]
    json.dump(list(old.values()), open(path, "w"), indent=0); print(YEAR, len(old), "scenarios: OTS rerun"); sys.exit(0)

if "--rerun" in OPTS:   # rerun the named new-status households in place inside their existing output files
    import glob
    n = 0
    for path in sorted(glob.glob(os.path.join(OUT, f"oracles_{YEAR}_*.json"))):
        if "_partial" in path: continue
        rows = json.load(open(path)); sc = {s["id"]: s for s in SC}; changed = False
        for k, row in enumerate(rows):
            if row["id"] in IDS:
                rows[k] = run_status_row(sc[row["id"]]); n += 1; changed = True; print(row["id"], "rerun", file=sys.stderr, flush=True)
        if changed: json.dump(rows, open(path, "w"), indent=0)
    print(YEAR, n, "households rerun"); sys.exit(0)

if "--refresh" in OPTS:
    import glob
    n = 0
    for path in sorted(glob.glob(os.path.join(OUT, f"oracles_{YEAR}_*.json"))):
        if "_partial" in path: continue
        rows = json.load(open(path)); sc = {s["id"]: s for s in SC}; changed = False
        for k, row in enumerate(rows):
            if IDS and row["id"] not in IDS: continue
            if stale(row, EN.get(row["id"])):
                rows[k] = run_status_row(sc[row["id"]]); n += 1; changed = True
                print(row["id"], "refreshed", file=sys.stderr, flush=True)
        if changed: json.dump(rows, open(path, "w"), indent=0)
    print(YEAR, n, "households refreshed with the engine's inputs"); sys.exit(0)

chunk = OPTS.get("--chunk")
ci, cn = (int(x) for x in chunk.split("/")) if chunk else (1, 1)
if "--homes" in OPTS:   # home households only -> out/homes_<YEAR>[.part<I>of<N>|_partial].json
    rows, k = [], -1
    for s in SC:
        if "home" not in s["input"]: continue
        if IDS and s["id"] not in IDS: continue
        k += 1
        if k % cn != ci - 1: continue
        rows.append(run_home_row(s)); print(s["id"], "done", file=sys.stderr, flush=True)
    suffix = "_partial" if IDS else (f".part{ci}of{cn}" if cn > 1 else "")
    json.dump(rows, open(os.path.join(OUT, f"homes_{YEAR}{suffix}.json"), "w"), indent=0)
    print(YEAR, "homes", len(rows), "scenarios through oracles"); sys.exit(0)
results = {"joint": []}
k = -1
for s in SC:
    st = STATUS(s["input"])
    if st not in WANT or "home" in s["input"]: continue   # home households: --homes
    if IDS and s["id"] not in IDS: continue
    k += 1
    if k % cn != ci - 1: continue
    if st != "joint":
        results.setdefault(st, []).append(run_status_row(s)); print(s["id"], "done", file=sys.stderr, flush=True); continue
    inp = s["input"]; en = EN[s["id"]]
    salt = en["detail"]["stateIncomeTaxPaid"]["line5a"]
    row = {"id": s["id"], "salt_input": salt}
    row["pe_nj"] = pe(inp, "NJ", salt)
    if any(x["workState"] == "NY" for x in inp["spouses"]):
        row["pe_ny"] = pe(inp, "NY", salt)
    row["tc"] = taxc(inp, salt)
    if YEAR == 2025:
        try: row["ots"] = ots(inp, salt, en)
        except Exception as e: row["ots_error"] = f"{type(e).__name__}: {e}"[:300]
    results["joint"].append(row)
    print(s["id"], "done", file=sys.stderr, flush=True)
for st, rows in results.items():
    if not rows: continue
    suffix = "" if st == "joint" else f"_{st}"
    if IDS: suffix += "_partial"
    elif cn > 1: suffix += f".part{ci}of{cn}"
    json.dump(rows, open(os.path.join(OUT, f"oracles_{YEAR}{suffix}.json"), "w"), indent=0)
    print(YEAR, st, len(rows), "scenarios through oracles")
