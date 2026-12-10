"""Run every scenario through the external oracles. usage: run_oracles.py YEAR [IDS...] -> out/oracles_<YEAR>.json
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
formula is re-checked independently in compare.py), the NY allocated tax used as NJ-COJ box 9a, and Form 2441 line 26
taxable dependent care benefits added to the OTS line 1a wages (zero in every scenario but the earned-income-limit cases)."""
import json, os, sys, warnings
warnings.filterwarnings("ignore")
HERE = os.path.dirname(os.path.abspath(__file__))
YEAR = int(sys.argv[1]); IDS = set(sys.argv[2:])
SC = json.load(open(os.path.join(HERE, "out", f"scenarios_{YEAR}.json")))
EN = {r["id"]: r for r in json.load(open(os.path.join(HERE, "out", f"engine_{YEAR}.json")))}
from policyengine_us import Simulation
import pandas as pd, taxcalc as tc
from tenforty.core import evaluate_form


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
    sit = {"people": people, "tax_units": {"tu": {"members": m, "state_and_local_sales_or_income_tax": {Y: salt},
                                                  "dependent_care_assistance_qualified_expenses": {Y: inp["childcare"] if care_kids else 0}}},
           "families": {"f": {"members": m}}, "spm_units": {"s": {"members": m}},
           "marital_units": {"mu": {"members": ["you", "spouse"]}}, "households": {"h": {"members": m, "state_name": {Y: state}}}}
    sim = Simulation(situation=sit)
    out = {}
    def c(v, person=False):
        try:
            r = sim.calculate(v, YEAR)
            out[v] = [float(r[0]), float(r[1])] if person else float(r[0])
        except Exception as e:
            out[v] = f"ERR {type(e).__name__}: {e}"[:160]
    if state == "NJ":
        for v in ["adjusted_gross_income", "standard_deduction", "itemized_taxable_income_deductions", "tax_unit_itemizes", "taxable_income",
                  "salt_deduction", "charitable_deduction", "regular_tax_before_credits", "alternative_minimum_tax", "income_tax_before_credits",
                  "ctc", "non_refundable_ctc", "refundable_ctc", "ctc_tax_liability_after_preceding_credits", "cdcc", "capped_cdcc", "eitc",
                  "net_investment_income_tax", "additional_medicare_tax", "taxable_dependent_care_benefits",
                  "income_tax", "nj_income_tax",
                  "nj_agi", "nj_total_exemptions", "nj_taxable_income_before_property_tax_deduction", "nj_property_tax_deduction",
                  "nj_taxable_income", "nj_main_income_tax", "nj_property_tax_credit", "nj_ctc", "nj_eitc", "nj_cdcc"]:
            c(v)
        for v in ["employee_social_security_tax", "employee_medicare_tax", "irs_employment_income", "payroll_tax_gross_wages"]:
            c(v, person=True)
    else:
        for v in ["ny_agi", "ny_deductions", "ny_itemized_deductions", "ny_exemptions", "ny_taxable_income", "ny_main_income_tax",
                  "ny_supplemental_tax", "ny_household_credit", "ny_eitc", "ny_cdcc"]:
            c(v)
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
    pol = tc.Policy()
    # TC models EITC / ACTC take-up with a random claiming probability; 9e99 = everyone claims (policy_current_law.json)
    pol.implement_reform({"eitc_claim_prob_scale": {YEAR: 9e99}, "actc_claim_prob_scale": {YEAR: 9e99}})
    calc = tc.Calculator(policy=pol, records=tc.Records(data=pd.DataFrame([row]), start_year=YEAR, gfactors=None, weights=None,
                                                                  adjust_ratios=None))
    calc.calc_all()
    out = {}
    for v in ["c00100", "standard", "c04470", "c21060", "c18300", "c19700", "c04800", "taxbc", "c09600", "c05800", "c07180", "c07220",
              "odc", "c11070", "eitc", "niit", "ptax_amc", "ptax_oasdi", "iitax"]:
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
    r = evaluate_form(YEAR, "US_1040", "NJ_1040", federal_form_values=fed, state_form_values=nj_state)
    f = r["federal"]
    out["fed"] = {k: f.get(k) for k in ["L1z", "L9", "L11", "L11a", "L11b", "L12", "L15", "L16", "A5d", "A5e", "A7", "A17", "Itemizing",
                                         "AMT_Form_6251_L11", "AMT_Form_6251_L7", "AMT_Form_6251_L10", "L17", "S2_1z", "S2_2", "S2_3"]}
    s = r["state"]
    out["nj"] = {k: s.get(k) for k in ["L13", "L27", "L29", "L38", "L39", "L41", "L42", "L43", "L44", "L45", "L56", "COJ_1", "COJ_2", "COJ_3",
                                        "COJ_6a", "COJ_7a", "COJ_8a", "COJ_9a", "I3a", "I3b", "I4", "H1", "H2"]}
    # IT196_41 (subtraction of the income taxes on IT-196 line 5) cannot be passed through tenforty, so the NY run gets
    # Schedule A line 5a = 0: IT-196 then has line 5 = 0 and line 41 = 0, which equals the true line 42 whenever the
    # federal AGI is at most $408,850 (no line 40 limitation). Above that the OTS NY itemized figure is not comparable.
    fed_ny = dict(fed); fed_ny.pop("A5a", None)
    r2 = evaluate_form(YEAR, "US_1040", "NY_IT201", federal_form_values=fed_ny, state_form_values={"L36": len(deps)})
    s2 = r2["state"]
    out["ny"] = {k: s2.get(k) for k in ["L19", "L24", "L33", "L34", "L35", "L36", "L37", "L38", "L39", "IT196_5", "IT196_40", "IT196_41",
                                         "IT196_42", "IT196_45", "IT196_46", "IT196_47", "IT196_49", "Check_Item"]}
    return out


ONLY_OTS = os.environ.get("ONLY_OTS") == "1"   # rerun only OpenTaxSolver into the existing out/oracles_<YEAR>.json
if ONLY_OTS:
    path = os.path.join(HERE, "out", f"oracles_{YEAR}.json"); old = {r["id"]: r for r in json.load(open(path))}
    for s in SC:
        row = old[s["id"]]; row.pop("ots", None); row.pop("ots_error", None)
        try: row["ots"] = ots(s["input"], row["salt_input"], EN[s["id"]])
        except Exception as e: row["ots_error"] = f"{type(e).__name__}: {e}"[:300]
    json.dump(list(old.values()), open(path, "w"), indent=0); print(YEAR, len(old), "scenarios: OTS rerun"); sys.exit(0)
results = []
for s in SC:
    if IDS and s["id"] not in IDS: continue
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
    results.append(row)
    print(s["id"], "done", file=sys.stderr, flush=True)
suffix = "" if not IDS else "_partial"
json.dump(results, open(os.path.join(HERE, "out", f"oracles_{YEAR}{suffix}.json"), "w"), indent=0)
print(YEAR, len(results), "scenarios through oracles")
