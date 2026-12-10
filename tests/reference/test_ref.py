#!/usr/bin/env python3
"""Checks ref.py against the TEST CASES sections and official table rows in research 01-08.
Exit code non-zero on any failure. XFAIL = research test case shown to be wrong (see notes)."""
import os
import sys
from decimal import Decimal as D

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ref  # noqa: E402

PASS, FAIL, XFAIL, XPASS = [], [], [], []


def check(name, got, want, xfail=None):
    if isinstance(want, bool) or isinstance(got, bool):
        ok = got is want
    elif isinstance(want, (list, tuple)):
        ok = len(got) == len(want) and all(D(str(g)) == D(str(w)) for g, w in zip(got, want))
    else:
        ok = D(str(got)) == D(str(want))
    if xfail:
        (XPASS if ok else XFAIL).append("%s: got %s, research %s (%s)" % (name, got, want, xfail))
    elif ok:
        PASS.append(name)
    else:
        FAIL.append("%s: got %s, want %s" % (name, got, want))


def hh(year, a=("none", 0), b=("none", 0), deps=(), **kw):
    sp = []
    for ws, sal in (a, b):
        sp.append({"workState": ws, "salary": sal, "k401": 0, "healthPremiums": 0,
                   "withheld": {"fed": None, "ny": None, "nj": None}})
    inp = {"year": year, "spouses": sp, "dcfsa": {"amount": 0, "spouse": 0},
           "dependents": [{"age": x, "student": False} for x in deps], "childcare": 0,
           "interest": 0, "ordDividends": 0, "qualDividends": 0, "stGains": 0, "ltGains": 0,
           "donations": 0, "propertyTax": 0, "mortgageInterest": 0}
    for k, v in kw.items():
        if k == "withheld":
            for i, w in enumerate(v):
                inp["spouses"][i]["withheld"].update(w)
        elif k == "dcfsa":
            inp["dcfsa"] = v
        else:
            inp[k] = v
    return ref.compute(inp)["values"]


# ---------------- 01 Federal: A. Tax Table rows ----------------
rows = [(25300, 2562, 2543), (8500, 853, 853), (7800, 783, 783), (50000, 5526, 5507),
        (75000, 8526, 8507), (87800, 10062, 10043), (88500, 10146, 10127),
        (96950, 11163, 11141), (99950, 11823, 11501)]
for ti, t25, t26 in rows:
    check("01-A table %s 2025" % ti, ref.fed_tax(2025, ti), t25)
    check("01-A table %s 2026" % ti, ref.fed_tax(2026, ti), t26)
# B. TCW
check("01-B TCW 2025 150000", ref.fed_tax(2025, 150000), 22828)
check("01-B TCW 2026 150000", ref.fed_tax(2026, 150000), 22424)
check("01-B TCW 2026 100400", ref.fed_tax(2026, 100400), 11552)
# C1
for y, ti, tax, after in ((2025, 88500, 10146, 5746), (2026, 87800, 10043, 5643)):
    v = hh(y, ("NJ", 120000), deps=(5, 8))
    check("01-C1 %s taxable" % y, v["fed_taxable_income"], ti)
    check("01-C1 %s tax" % y, v["fed_regular_tax"], tax)
    check("01-C1 %s CTC" % y, v["fed_ctc_nonrefundable"], 4400)
    check("01-C1 %s ACTC" % y, v["fed_actc"], 0)
    check("01-C1 %s tax after credits" % y, v["fed_regular_tax"] - v["fed_ctc_nonrefundable"], after)
# C2 (EITC ignored by the case; ACTC independent of EIC since 16b < 5,100)
for y, ti, tax in ((2025, 8500, 853), (2026, 7800, 783)):
    v = hh(y, ("NJ", 40000), deps=(5, 8))
    check("01-C2 %s taxable" % y, v["fed_taxable_income"], ti)
    check("01-C2 %s tax" % y, v["fed_regular_tax"], tax)
    check("01-C2 %s CTC nonref" % y, v["fed_ctc_nonrefundable"], tax)
    check("01-C2 %s ACTC" % y, v["fed_actc"], 3400)
# C3
for y in (2025, 2026):
    v = hh(y, ("NJ", 425500), deps=(10, 18))
    check("01-C3 %s CTC after phaseout" % y, v["fed_ctc_nonrefundable"], 1400)
# C4 SALT
check("01-C4 2025", ref.salt_limit(2025, D(45000), D(550000)), 25000)
check("01-C4 2026", ref.salt_limit(2026, D(45000), D(550000)), 26900)
check("01-C4 700k 2025", ref.salt_limit(2025, D(45000), D(700000)), 10000)
check("01-C4 700k 2026", ref.salt_limit(2026, D(45000), D(700000)), 10000)
# C5 (SALT floor 10,000 reached via NJ tax; mortgage 50,000)
v = hh(2026, ("NJ", 900000), mortgageInterest=50000)
check("01-C5 itemized total", v["fed_itemized_total"], 56760)
check("01-C5 taxable", v["fed_taxable_income"], 843240)
check("01-C5 tax", v["fed_regular_tax"], 234163)

# ---------------- 02 Payroll ----------------
v = hh(2026, ("NY", 250000), ("NJ", 80000))
for k, want in (("ss_a", 11439), ("medicare_a", 3625), ("ny_sdi_a", 31), ("ny_pfl_a", 412),
                ("ss_b", 4960), ("medicare_b", 1160), ("nj_ui_b", 190), ("nj_tdi_b", 152),
                ("nj_fli_b", 184), ("fed_addl_medicare", 720), ("fed_addl_medicare_withheld", 450)):
    check("02-A 2026 " + k, v[k], want)
v = hh(2025, ("NY", 250000), ("NJ", 80000))
for k, want in (("ss_a", 10918), ("medicare_a", 3625), ("ny_sdi_a", 31), ("ny_pfl_a", 355),
                ("ss_b", 4960), ("nj_ui_b", 184), ("nj_tdi_b", 184), ("nj_fli_b", 264),
                ("fed_addl_medicare", 720), ("fed_addl_medicare_withheld", 450)):
    check("02-B 2025 " + k, v[k], want)
v = hh(2026, ("NY", 180000), ("NY", 180000))
for k, want in (("ss_a", 11160), ("ss_b", 11160), ("medicare_a", 2610), ("ny_pfl_b", 412),
                ("fed_addl_medicare", 990), ("fed_addl_medicare_withheld", 0)):
    check("02-C 2026 " + k, v[k], want)

# ---------------- 03 New York ----------------
check("03 table example 38,275 (2025)", ref.ny_line38(2025, D(60000), D(38275)), 1773)
check("03 TI 60,000 2025", ref.ny_line38(2025, D(76050), D(60000)), 2969)
check("03 TI 60,000 2026", ref.ny_line38(2026, D(76050), D(60000)), 2909)
for ti, agi, t25, t26 in ((150000, 166050, 8250, 8100), (250000, 266050, 15000, 14750),
                          (400000, 416050, 27400, 27400), (1200000, 1216050, 82200, 82200)):
    check("03 line38 TI %s 2025" % ti, ref.ny_line38(2025, D(agi), D(ti)), t25)
    check("03 line38 TI %s 2026" % ti, ref.ny_line38(2026, D(agi), D(ti)), t26)
check("03 pct 12000/36000", ref.rhu(D(12000) / D(36000), 4), "0.3333")
check("03 pct 25000/15000", ref.rhu(D(25000) / D(15000), 4), "1.6667")
check("03 household 28-32k 2 people", ref.ny_household_credit(D(30000), 2), 25)
check("03 IT-196 union dues 1,628 x (1-.6973)", ref.it196_line41(D(1628), ref.rhu(D(1290) / D(1850), 4)), 493)
for y, l38, tax in ((2025, 21464, 12265), (2026, 21313, 12178)):
    v = hh(y, ("NY", 200000), ("NJ", 150000), deps=(10, 12))
    check("03 Flow A %s line38" % y, v["ny_tax_before_credits"], l38)
    check("03 Flow A %s pct" % y, v["ny_income_pct"], "0.5714")
    check("03 Flow A %s line46" % y, v["ny_tax"], tax)
for y, l38 in ((2025, 5467), (2026, 5363)):
    v = hh(y, ("NY", 120000))
    check("03 Flow B %s line38" % y, v["ny_tax_before_credits"], l38)
    check("03 Flow B %s allocated" % y, v["ny_tax"], l38)
for y, l38, tax in ((2025, 4230, 2538), (2026, 4147, 2488)):
    v = hh(y, ("NY", 60000), ("NJ", 40000), deps=(20,))
    check("03 Flow C %s taxable" % y, v["ny_taxable_income"], 82950)
    check("03 Flow C %s line38" % y, v["ny_tax_before_credits"], l38)
    check("03 Flow C %s line46" % y, v["ny_tax"], tax)

# ---------------- 04 New Jersey ----------------
for ti, want in ((40000, 630), (90000, 2199), (180000, 7424), (450000, 24623), (1200000, 94158),
                 (39850, 628), (41050, 649), (43000, 683), (60000, 1051), (70000, 1296),
                 (75000, 1471), (91000, 2254), (98450, 2666), (99950, 2749), (0, 0), (50, 1),
                 (39875, 628), (98490, 2666)):
    check("04 NJ tax %s" % ti, ref.nj_tax(ti), want)
# GIT-3W examples: COJ line 8 / 9 given line 7 tax
for name, l1, l2, tax, box, l8, l9 in (
        ("Ex2", 105000, 115000, 5136, 4900, 4689, 4689),
        ("Ex3", 105000, 115000, 5136, 4631, 4689, 4631),
        ("Ex6", 65000, 100490, 2666, 3900, 1724, 1724),
        ("Ex7", 100000, 125000, 5773, 4800, 4618, 4618),
        ("Ex8", 95000, 115000, 3863, 3736, 3191, 3191),
        ("Ex9 sched1", 20000, 45000, 683, 1690, 304, 304),
        ("Ex9 sched2", 10000, 45000, 683, 45, 152, 45),
        ("Ex10", 12500, 38500, 560, 400, 182, 182),
        ("Ex15", 28000, 30000, 438, 1238, 409, 409)):
    c = ref.coj_column(D(l1), D(l2), None, D(box), tax=tax)
    check("04 GIT-3W %s line8" % name, c["line8"], l8)
    check("04 GIT-3W %s line9" % name, c["line9"], l9)
c = ref.coj_column(D(65000), D(100490), None, D(3900), tax=2666)
check("04 GIT-3W Ex6 line3", c["line3"], "0.6468305")
# Example 5: NY and DE schedules on tax 2,254
GIT5 = "GIT-3W prints 1,223 / 920 = truncation; Examples 4 and 9 round half-up (432.67->433, 303.55->304), and the NJ instructions say round"
c = ref.coj_column(D(50500), D(93000), None, D(2600), tax=2254)
check("04 GIT-3W Ex5 NY line8", c["line8"], 1223, xfail=GIT5)
c2 = ref.coj_column(D(38000), D(93000), None, D(930), tax=2254)
check("04 GIT-3W Ex5 DE line8", c2["line8"], 920, xfail=GIT5)
check("04 GIT-3W Ex5 line44", c["line9"] + c2["line9"], 2143, xfail=GIT5)
# Example 4: Worksheet I with property tax 1,950
r = ref.nj_coj_with_property(D(30000), D(45000), D(43000), D(1950), D(1735), True)
check("04 Ex4 colA line7", r["colA"]["line7"], 649)
check("04 Ex4 colA line8", r["colA"]["line8"], 433)
check("04 Ex4 colB line7", r["colB"]["line7"], 683)
check("04 Ex4 colB line8", r["colB"]["line8"], 455)
check("04 Ex4 WS-I line4", r["wsI4"], 12)
check("04 Ex4 uses credit", r["use_deduction"], False)
check("04 Ex4 line44", r["line44"], 455)
check("04 Ex4 line56", r["credit56"], 50)
# Section C synthetic
r = ref.nj_coj_with_property(D(200000), D(250000), D(248000), D(15000), D(11000), True)
check("04-C colA line7", r["colA"]["line7"], 10800)
check("04-C colA line8", r["colA"]["line8"], 8640)
check("04-C colB line7", r["colB"]["line7"], 11755)
check("04-C colB line8", r["colB"]["line8"], 9404)
check("04-C WS-I line4", r["wsI4"], 191)
check("04-C line42", r["line42"], 233000)
check("04-C line44", r["line44"], 8640)
check("04-C line45", r["line43"] - r["line44"], 2160)

# ---------------- 05 Charitable (federal deduction pipeline) ----------------
for name, y, agi, other, gift, ti, tax in (
        ("F-A25", 2025, 150000, 14000, 10000, 118500, 15898),
        ("F-A26", 2026, 150000, 14000, 10000, 115800, 14900),
        ("F-B25", 2025, 300000, 55000, 10000, 235000, 42094),
        ("F-B26", 2026, 300000, 55400, 10000, 236100, 41860),
        ("F-C25", 2025, 200000, 28000, 10000, 162000, 25468),
        ("F-C26", 2026, 200000, 28000, 10000, 163000, 25284),
        ("F-D25", 2025, 1200000, 40000, 10000, 1150000, 349563),  # 349,562.50 rounded half-up
        ("F-FLOOR", 2026, 200000, 50000, 1000, 150000, None)):
    dch = ref.deduction_choice(y, D(agi), D(0), D(other), D(gift))
    check("05 %s taxable" % name, dch["ti"], ti)
    if tax is not None:
        check("05 %s tax" % name, ref.fed_tax(y, dch["ti"]), tax)
# F-D26: SPEC rule 5 uses the IRS 5.4% worksheet; research gives the 5.4% figures 350,763.62 / 352,163.70
dch = ref.deduction_choice(2026, D(1200000), D(0), D(40000), D(10000))
check("05 F-D26 itemized (5.4%)", dch["sa"]["total"], 41624)
check("05 F-D26 tax (5.4%)", ref.fed_tax(2026, dch["ti"]), 350764)
dch0 = ref.deduction_choice(2026, D(1200000), D(0), D(40000), D(0))
check("05 F-D26 no-gift tax (5.4%)", ref.fed_tax(2026, dch0["ti"]), 352164)
check("05 F-D26 saving", ref.fed_tax(2026, dch0["ti"]) - ref.fed_tax(2026, dch["ti"]), 1400)
dch = ref.deduction_choice(2026, D(80000), D(0), D(0), D(1500))
check("05 F-170p-CAP taxable", dch["ti"], 46300)
check("05 F-170p-CAP tax", ref.fed_tax(2026, dch["ti"]), 5060,
      xfail="research uses the rate formula; it notes the mandatory Tax Table differs. Table row 46,300-46,350 midpoint gives 5,063")
# NY IT-196 deltas from a 10,000 gift (base: 20,000 property tax, already itemizing)
for name, agi, delta in (("NY-1", 180000, 10000), ("NY-2", 300000, 7500), ("NY-3", 225000, 8750),
                         ("NY-4", 500000, 6250), ("NY-5", 700000, 5000), ("NY-6", 1200000, 5000),
                         ("NY-7", 12000000, 2500)):
    a = ref.it196(2025, D(agi), D(agi), D(0), D(20000), D(0), D(10000))["line49"]
    b = ref.it196(2025, D(agi), D(agi), D(0), D(20000), D(0), D(0))["line49"]
    check("05 %s line47 delta" % name, a - b, delta)

# ---------------- 06 official values from the oracle comparison ----------------
check("06 NY table TI 23,950", ref.ny_line38(2025, D(40000), D(23950)), 996)
check("06 NY table TI 42,950", ref.ny_line38(2025, D(59000), D(42950)), 2031)
check("06 NY schedule TI 83,950 AGI 100,000", ref.ny_line38(2025, D(100000), D(83950)), 4285)
check("06 NY WS1 TI 131,950 AGI 150,000", ref.ny_line38(2025, D(150000), D(131950)), 7206)
check("06 NJ 98,000", ref.nj_tax(98000), 2641)
check("06 NJ 56,500", ref.nj_tax(56500), 965)
for y, std, before, fit, ss in ((2025, 31500, 26898, 22498, 10918), (2026, 32200, 26340, 21940, 11439)):
    v = hh(y, ("NJ", 200000), deps=(8, 5))
    check("06 PE sample %s std" % y, v["fed_std_deduction"], std)
    check("06 PE sample %s tax before credits" % y, v["fed_regular_tax"], before)
    check("06 PE sample %s CTC" % y, v["fed_ctc_nonrefundable"], 4400)
    check("06 PE sample %s fed total" % y, v["fed_total_tax"], fit)
    check("06 PE sample %s SS" % y, v["ss_a"], ss)
    check("06 PE sample %s Medicare" % y, v["medicare_a"], 2900)
    check("06 PE sample %s NJ taxable" % y, v["nj_taxable_income"], 195000)
    check("06 PE sample %s NJ tax" % y, v["nj_tax_before_credits"], 8379)
v = hh(2025, ("NY", 200000), deps=(8, 5))
check("06 worked check NY 200k 2 kids line38", v["ny_tax_before_credits"], 10731)

# ---------------- 07 Investment income ----------------
for y, fedtax, l38, nytax, cred in ((2025, 20398, 9328, 7773, 6080), (2026, 19840, 9163, 7636, 6080)):
    v = hh(y, ("NY", 150000), ordDividends=10000, qualDividends=10000, ltGains=20000)
    check("07a %s fed tax" % y, v["fed_regular_tax"], fedtax)
    check("07a %s AMT" % y, v["fed_amt"], 0)
    check("07a %s NIIT" % y, v["fed_niit"], 0)
    check("07a %s NY line38" % y, v["ny_tax_before_credits"], l38)
    check("07a %s NY pct" % y, v["ny_income_pct"], "0.8333")
    check("07a %s NY tax" % y, v["ny_tax"], nytax)
    check("07a %s NJ tax" % y, v["nj_tax_before_credits"], 7296)
    check("07a %s NJ COJ" % y, v["nj_coj_credit"], cred)
    check("07a %s NJ after COJ" % y, v["nj_total_tax"], 1216)
for y, fedtax, l38, nytax in ((2025, 9216, 6083, 5147), (2026, 8843, 5969, 5051)):
    v = hh(y, ("NY", 110000), ordDividends=20000, qualDividends=20000)
    check("07b %s fed tax" % y, v["fed_regular_tax"], fedtax)
    check("07b %s AMT" % y, v["fed_amt"], 0)
    check("07b %s NY line38" % y, v["ny_tax_before_credits"], l38)
    check("07b %s NY pct" % y, v["ny_income_pct"], "0.8462")
    check("07b %s NY tax" % y, v["ny_tax"], nytax)
    check("07b %s NJ tax" % y, v["nj_tax_before_credits"], 4297)
    check("07b %s NJ COJ" % y, v["nj_coj_credit"], 3636)
    check("07b %s NJ due" % y, v["nj_total_tax"], 661)
# (c): stipulated SALT 38,000 = NY withheld + NY payroll contributions (SDI 31.20 + PFL)
for y, nyw, fedtax, ti, item in ((2025, D("37614.27"), 85894, 455000, 45000),
                                 (2026, D("37556.89"), 85996, 457500, 42500)):
    w = ({"ny": nyw, "nj": 0}, {})
    v = hh(y, ("NY", 400000), ltGains=100000, donations=7000, withheld=w)
    check("07c %s SALT" % y, v["fed_salt_deduction"], 38000)
    check("07c %s itemized" % y, v["fed_itemized_total"], item)
    check("07c %s taxable" % y, v["fed_taxable_income"], ti)
    check("07c %s fed tax" % y, v["fed_regular_tax"], fedtax)
    check("07c %s AMT" % y, v["fed_amt"], 0)
    check("07c %s NIIT prorate" % y, v["fed_niit"], 3511)
    check("07c %s Addl Medicare" % y, v["fed_addl_medicare"], 1350)
    check("07c %s NY itemizes" % y, v["ny_itemizes"], False)
    check("07c %s NY line38" % y, v["ny_tax_before_credits"], 33150)
    check("07c %s NY tax" % y, v["ny_tax"], 26520)
    check("07c %s NJ COJ" % y, v["nj_coj_credit"], 22144)
    check("07c %s NJ due" % y, v["nj_total_tax"], 5536)
    inp_none = {"niitStateTaxAllocation": "none"}
    v = hh(y, ("NY", 400000), ltGains=100000, donations=7000, withheld=w, options=inp_none)
    check("07c %s NIIT no allocation" % y, v["fed_niit"], 3800)

# ---------------- 08 Childcare ----------------
for y, fed, nytax, nj in ((2025, 600, 2709, 120), (2026, 1050, 2903, 210)):
    v = hh(y, ("NY", 70000), ("NJ", 30000), deps=(3,), childcare=10000)
    check("08-T1 %s fed credit" % y, v["fed_care_credit"], fed)
    check("08-T1 %s NY credits (line 41)" % y, v["ny_credits"], 360 if y == 2025 else 0)
    check("08-T1 %s NY tax" % y, v["ny_tax"], nytax)
    check("08-T1 %s NJ line42" % y, v["nj_taxable_income"], 96500)
    check("08-T1 %s NJ credit" % y, v["nj_care_credit"], nj)
for y, fed, nyc in ((2025, 1200, 240), (2026, 1620, 0)):
    v = hh(y, ("NY", 120000), ("NJ", 60000), deps=(4, 8), childcare=15000)
    check("08-T2 %s fed credit" % y, v["fed_care_credit"], fed)
    check("08-T2 %s NY credit" % y, v["ny_credits"], nyc)
    check("08-T2 %s NJ line42" % y, v["nj_taxable_income"], 175000)
    check("08-T2 %s NJ credit" % y, v["nj_care_credit"], 0)
for y, fsa, agi, fed, nyc in ((2025, 5000, 195000, 200, 40), (2026, 7500, 192500, 0, 0)):
    v = hh(y, ("NY", 150000), ("NJ", 50000), deps=(4, 8), childcare=20000,
           dcfsa={"amount": fsa, "spouse": 0})
    check("08-T3 %s AGI" % y, v["fed_agi"], agi)
    check("08-T3 %s fed credit" % y, v["fed_care_credit"], fed)
    check("08-T3 %s NY credit" % y, v["ny_credits"], nyc)
    check("08-T3 %s NJ wages A (FSA added back)" % y, v["nj_wages_a"], 150000)
    check("08-T3 %s NJ credit" % y, v["nj_care_credit"], 0)
for agi, rate, amt in ((43000, ".36", 2160), (43001, ".35", 2100), (150000, ".35", 2100),
                       (150001, ".34", 2040), (206000, ".21", 1260), (206001, ".20", 1200)):
    check("08-T4 2026 rate AGI %s" % agi, ref.care_rate(2026, D(agi)), rate)
    check("08-T4 2026 credit AGI %s" % agi, ref.rhu(6000 * ref.care_rate(2026, D(agi))), amt)
for agi, rate, amt in ((15000, ".35", 1050), (15001, ".34", 1020), (43000, ".21", 630), (43001, ".20", 600)):
    check("08-T5 2025 rate AGI %s" % agi, ref.care_rate(2025, D(agi)), rate)
    check("08-T5 2025 credit AGI %s" % agi, ref.rhu(3000 * ref.care_rate(2025, D(agi))), amt)
for y, fed, nj in ((2025, 500, 200), (2026, 875, 350)):
    v = hh(y, ("NJ", 57500), ("NJ", 2500), deps=(5,), childcare=5000)
    check("08-T6 %s fed credit" % y, v["fed_care_credit"], fed)
    check("08-T6 %s NJ line42" % y, v["nj_taxable_income"], 56500)
    check("08-T6 %s NJ credit" % y, v["nj_care_credit"], nj)
for l42, want in ((30000, 500), (30001, 400), (150000, 100), (150001, 0)):
    check("08-T7 NJ tier %s" % l42, ref.nj_care_credit(D(l42), D(1000)), want)
for y in (2025, 2026):
    v = hh(y, ("NY", 100000), deps=(5,), childcare=5000)
    check("08-T8 %s one earner fed" % y, v["fed_care_credit"], 0)
    check("08-T8 %s one earner NJ" % y, v["nj_care_credit"], 0)
    check("08-T8 %s one earner NY" % y, v["ny_credits"], 0)
check("08-T10 2025", ref.salt_limit(2025, D(45000), D(550000)), 25000)
check("08-T10 2026", ref.salt_limit(2026, D(45000), D(550000)), 26900)

# ---------------- contract checks (spec: Withholding and balances, Outputs) ----------------
v = hh(2025, ("NY", 200000), ("NJ", 150000), withheld=({"ny": 5000}, {}))
check("withholding/outputs one NY field given -> others 0", v["ny_withheld"], 5000)
check("withholding/outputs NJ both blank -> assumed", v["nj_balance"], 0)
check("withholding/outputs nj_income_taxed_by_ny", v["nj_income_taxed_by_ny"], 200000)
check("withholding/outputs ny_source_wages_b", v["ny_source_wages_b"], 0)

# ---------------- 09 EIC table lookups (MFJ) ----------------
for y, k, amt, want in ((2025, 0, 10000, 649), (2025, 1, 12740, 4328), (2025, 2, 30480, 7152),
                        (2025, 3, 45025, 4981), (2025, 1, 57552, 0), (2025, 2, 64410, 3),
                        (2025, 3, 68674, 3), (2025, 3, 68675, 0), (2025, 0, 26205, 1),
                        (2026, 0, 10000, 664), (2026, 1, 13030, 4427), (2026, 2, 31170, 7316),
                        (2026, 3, 45025, 5311), (2026, 1, 58855, 1), (2026, 2, 65870, 5),
                        (2026, 3, 70243, 5), (2026, 2, 65899, 0)):
    check("09 EIC table %s %d kids %s" % (y, k, amt), ref.eic_table(y, k, amt), want)
# Worksheet A combination: 2 children, earned 40,000, AGI 41,000
for y, l2, l5, eic in ((2025, 5140, 4929, 4929), (2026, 5449, 5238, 5238)):
    check("09 WS-A %s line2" % y, ref.eic_table(y, 2, 40000), l2)
    check("09 WS-A %s line5" % y, ref.eic_table(y, 2, 41000), l5)
    check("09 WS-A %s EIC" % y, ref.eic_amount(y, 2, D(40000), D(41000), D(1000)), eic)
check("09 IT-215 line12 0.30 x 4,929", ref.it215(D(4929), D(5000), D(0))["l12"], 1479)
r = hh(2025, ("NJ", 40000), deps=(5, 8), interest=1000)
check("09 WS-A 2025 full household fed_eitc", r["fed_eitc"], 4929)
check("09 WS-A 2025 full household NJ EITC 40% (1,971.60 half-up)", r["nj_eitc"], 1972)
check("09 WS-A 2026 full household fed_eitc", hh(2026, ("NJ", 40000), deps=(5, 8), interest=1000)["fed_eitc"], 5238)
# Worksheet A line 5 skip: AGI below the MFJ threshold uses the earned income lookup only
check("09 WS-A AGI < threshold", ref.eic_amount(2025, 2, D(20000), D(20500), D(500)), ref.eic_table(2025, 2, 20000))
check("09 EIC investment limit 2025 11,951", ref.eic_amount(2025, 2, D(20000), D(20000), D(11951)), 0)
check("09 EIC investment limit 2025 11,950", ref.eic_amount(2025, 2, D(20000), D(20000), D(11950)),
      ref.eic_table(2025, 2, 20000))
check("09 EIC investment limit 2026 12,200", ref.eic_amount(2026, 2, D(20000), D(20000), D(12200)),
      ref.eic_table(2026, 2, 20000))
check("09 EIC amount 0", ref.eic_table(2025, 1, 0), 0)

# Exhaustive: every MFJ cell of the parsed EIC Tables (both ends of each band; footnote sub-bands too)
ORACLE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "oracle-data")
import json  # noqa: E402
for y in (2025, 2026):
    rows = json.load(open(os.path.join(ORACLE, "eic-%d.json" % y)))["rows"]
    bad, n = [], 0
    for row in rows:
        for k, cell in enumerate(row["mfj"]):
            n += 1
            if isinstance(cell, dict):
                pts = [(row["at_least"], cell["credit_below_split"]), (cell["split_at"] - 1, cell["credit_below_split"]),
                       (cell["split_at"], cell["credit_at_or_above_split"]), (row["less_than"] - 1, cell["credit_at_or_above_split"])]
            else:
                pts = [(row["at_least"], cell), (row["less_than"] - 1, cell)]
            for amt, want in pts:
                got = ref.eic_table(y, k, amt)
                if got != want:
                    bad.append("%d kids amount %s got %s want %s" % (k, amt, got, want))
    for k in range(4):
        if ref.eic_table(y, k, rows[-1]["less_than"]) != 0:
            bad.append("%d kids beyond table not 0" % k)
    check("09 EIC table %d exhaustive MFJ (%d cells, %d mismatches%s)"
          % (y, n, len(bad), (": " + "; ".join(bad[:5])) if bad else ""), len(bad), 0)
    check("09 EIC table %d MFJ cell count" % y, n, 5496 if y == 2025 else 5620)

# ---------------- 09 IT-216 tables vs oracle JSON (every band, both ends) ----------------
it = json.load(open(os.path.join(ORACLE, "it216-2025.json")))
for key, table in (("line10_table", ref.IT216_LINE10), ("limitation_table", ref.IT216_LINE13)):
    bands = it[key]
    bad = []
    if len(bands) != len(table):
        bad.append("band count %d vs %d" % (len(table), len(bands)))
    for b in bands:
        want = D(b["decimal"])
        pts = []
        if b["over"] is None:
            pts += [-5000, 0]
        else:
            pts.append(b["over"] + 1)
        pts.append(b["not_over"] if b["not_over"] is not None else 10 ** 9)
        if b["over"] is not None and b["not_over"] is not None:
            pts.append(D(b["over"]) + D("0.01"))
        for x in pts:
            if ref.band_lookup(table, x) != want:
                bad.append("%s at %s" % (key, x))
    check("09 IT-216 %s exhaustive (%d bands, %d mismatches)" % (key, len(bands), len(bad)), len(bad), 0)
check("09 IT-216 line13 band count", len(ref.IT216_LINE13), 154)
check("09 IT-216 line13 50,000 (inclusive)", ref.band_lookup(ref.IT216_LINE13, 50000), "1.000")
check("09 IT-216 line13 50,001", ref.band_lookup(ref.IT216_LINE13, 50001), "1.162")
check("09 IT-216 line10 43,000", ref.band_lookup(ref.IT216_LINE10, 43000), ".21")
check("09 IT-216 line10 43,001", ref.band_lookup(ref.IT216_LINE10, 43001), ".20")

# ---------------- 09 IT-216 (2025) cases A-D ----------------
BIG = D(10 ** 6)
check("09 IT-216 A", ref.it216(D(100000), D(100000), 2, D(10000), D(60000), D(40000), D(0))["l14"], 720)
ITB = ("research reads the 52,000-52,200 band as 1.025; it216-2025.json and the IT-216-I p.7 PDF text "
       "(row '52,000 / 52,200 1.037') give 1.037, so 600 x 1.037 = 622; 1.025 is the 52,200-52,400 band")
rb = ref.it216(D(52100), D(52100), 1, D(4000), D(30000), D(22100), D(0))
check("09 IT-216 B line11", rb["l11"], 600)
check("09 IT-216 B line13", rb["l13"], "1.025", xfail=ITB)
check("09 IT-216 B line14", rb["l14"], 615, xfail=ITB)
check("09 IT-216 B line14 (corrected 1.037)", rb["l14"], 622)
check("09 IT-216 C", ref.it216(D(200000), D(200000), 3, D(9000), BIG, BIG, D(0))["l14"], 300)
rd = ref.it216(D(140000), D(140000), 2, D(12000), D(80000), D(60000), D(5000))
check("09 IT-216 D line3b", rd["l3b"], 1000)
check("09 IT-216 D line5", rd["l5"], 1000)
check("09 IT-216 D line11", rd["l11"], 200)
check("09 IT-216 D line14", rd["l14"], 120)

# ---------------- 09 IT-215 / household credit ----------------
r = ref.it215(D(1000), D(200), D(75))       # L12 300; L15 = min(200, 75) = 75; L16 225
check("09 IT-215 line15 = min(tax, household)", r["l15"], 75)
check("09 IT-215 line16", r["l16"], 225)
check("09 IT-215 line16 floored at 0", ref.it215(D(100), D(500), D(60))["l16"], 0)
for fagi, size, want in ((-100, 2, 105), (5000, 4, 135), (5001, 4, 120), (20000, 3, 90), (20001, 3, 80),
                         (32000, 4, 35), (32001, 4, 0), (4000, 9, 210), (30000, 8, 55)):
    check("09 household FAGI %s size %s" % (fagi, size), ref.ny_household_credit(D(fagi), size), want)

# ---------------- 09 Form 2441 Part III ----------------
p3 = ref.form2441_part3(2025, D(5000), D(12000), D(80000), D(60000), 2)
for ln, want in ((12, 5000), (15, 5000), (16, 12000), (17, 5000), (20, 5000), (21, 5000), (23, 5000),
                 (25, 5000), (26, 0), (27, 6000), (28, 5000), (29, 1000), (30, 7000), (31, 1000)):
    check("09 2441-III case1 line%d" % ln, p3[ln], want)
check("09 2441-III case1 credit", ref.form2441_credit(2025, D(140000), 2, D(12000), D(80000), D(60000), D(5000))[0], 200)
p3 = ref.form2441_part3(2025, D(5000), D(3000), D(80000), D(60000), 1)
for ln, want in ((17, 3000), (20, 3000), (25, 3000), (23, 5000), (26, 2000), (27, 3000), (28, 3000), (29, 0), (31, 0)):
    check("09 2441-III case2 line%d" % ln, p3[ln], want)
check("09 2441-III case2 credit", ref.form2441_credit(2025, D(140000), 1, D(3000), D(80000), D(60000), D(5000))[0], 0)
p3 = ref.form2441_part3(2026, D(7500), D(12000), D(80000), D(60000), 2)
for ln, want in ((20, 7500), (21, 7500), (25, 7500), (26, 0), (27, 6000), (28, 7500), (29, -1500), (31, 0)):
    check("09 2441-III case3 2026 line%d" % ln, p3[ln], want)
# case 2 through the engine: 2,000 of taxable benefits on line 1e, no FICA on it
# The forfeit rule (spec: Validation and clamps check 11) changes the engine expectation: the 2,000 of FSA above the 3,000 of childcare is
# forfeited (line 14), so line 26 is 0 (was 137,000 / 77,000 with the 2,000 taxed on line 1e).
v = hh(2025, ("NJ", 80000), ("NJ", 60000), deps=(5,), childcare=3000, dcfsa={"amount": 5000, "spouse": 0})
check("09 2441-III case2 engine fed_wages (forfeit: 2,000 forfeited, box 1 only)", v["fed_wages"], 135000)
check("09 2441-III case2 engine fed_wages_a (forfeit)", v["fed_wages_a"], 75000)
check("09 2441-III case2 engine fed_wages sum", v["fed_wages_a"] + v["fed_wages_b"], v["fed_wages"])
check("09 2441-III case2 engine SS wages exclude FSA", v["ss_a"], int(ref.rhu(D(75000) * D("0.062"))))
check("09 2441-III case2 engine fed credit", v["fed_care_credit"], 0)
# FSA above the limit is clamped with a warning (spec: Validation and clamps check 2)
inp = {"year": 2026, "spouses": [{"workState": "NJ", "salary": 80000}, {"workState": "NJ", "salary": 60000}],
       "dcfsa": {"amount": 8000, "spouse": 0}, "dependents": [{"age": 4}, {"age": 6}], "childcare": 12000}
res = ref.compute(inp)
check("09 FSA 8,000 clamped to 7,500: fed_wages_a", res["values"]["fed_wages_a"], 72500)
check("09 FSA clamp warning", any("clamped" in w and "dependent care" in w for w in res["warnings"]), True)
check("09 FSA clamp: no credit", res["values"]["fed_care_credit"], 0)
check("09 FSA clamp: NJ wages keep FSA", res["values"]["nj_wages_a"], 80000)
# IT-216 with the FSA through the engine (08-T3 style): NY credit 40 in 2025
check("09 IT-216 D via engine detail", ref.compute({"year": 2025, "spouses": [
    {"workState": "NY", "salary": 80000}, {"workState": "NJ", "salary": 60000}],
    "dcfsa": {"amount": 5000, "spouse": 0}, "dependents": [{"age": 4}, {"age": 8}],
    "childcare": 12000})["detail"]["it216"]["l3b"], 1000)

# ---------------- 09 NJ no-child EITC, no-child federal EIC ----------------
for y, flat in ((2025, 260), (2026, 266)):
    v = hh(y, ("NJ", 12000))
    check("09 no-child %s fed EIC > 0" % y, v["fed_eitc"] > 0, True)
    check("09 no-child %s NJ EITC flat" % y, v["nj_eitc"], flat)
    v = hh(y, ("NJ", 30000))
    check("09 no-child %s above completed phaseout: no EIC" % y, v["fed_eitc"], 0)
    check("09 no-child %s above completed phaseout: no NJ EITC" % y, v["nj_eitc"], 0)
check("09 age-20 non-student is not an EIC child", ref.compute({"year": 2025, "spouses": [
    {"workState": "NJ", "salary": 40000}, {"workState": "none"}], "dependents": [{"age": 20}]})["detail"]["n_eic_children"], 0)
check("09 age-23 student is an EIC child", ref.compute({"year": 2025, "spouses": [
    {"workState": "NJ", "salary": 40000}, {"workState": "none"}],
    "dependents": [{"age": 23, "student": True}]})["detail"]["n_eic_children"], 1)
check("09 age-18 is an EIC child", ref.compute({"year": 2025, "spouses": [
    {"workState": "NJ", "salary": 40000}, {"workState": "none"}], "dependents": [{"age": 18}]})["detail"]["n_eic_children"], 1)

# ---------------- 09 IT-215 through the engine (NY worker with EIC) ----------------
res = ref.compute({"year": 2025, "spouses": [{"workState": "NY", "salary": 40000}, {"workState": "none"}],
                   "dependents": [{"age": 5}, {"age": 8}], "interest": 1000})
d215 = res["detail"]["it215"]
check("09 IT-215 engine line12", d215["l12"], 1479)
check("09 IT-215 engine line15 = min(line38, household)", d215["l15"], min(res["values"]["ny_tax_before_credits"], 0))

# ---------------- 09 Form 6251 line 2a ----------------
v = ref.compute({"year": 2026, "spouses": [{"workState": "NJ", "salary": 900000}, {"workState": "none"}],
                 "mortgageInterest": 50000})
check("09 6251 2026 itemizer line2a = Sch A line 7 (10,000)", v["detail"]["f6251_line2a"], 10000)
check("09 6251 2026 itemizer AMTI = AGI - post-68 total + line 7",
      v["detail"]["amti"], 900000 - v["values"]["fed_itemized_total"] + 10000)
v = ref.compute({"year": 2026, "spouses": [{"workState": "NJ", "salary": 100000}, {"workState": "none"}],
                 "donations": 3000})
check("09 6251 2026 non-itemizer line2a = 12e only", v["detail"]["f6251_line2a"], 32200)
check("09 6251 2026 non-itemizer AMTI keeps 12f deducted", v["detail"]["amti"], 100000 - 2000)

# ---------------- 09 IT-196 line 41 (Worksheet 2 rounding) and line 5 uncapped ----------------
check("09 IT-196 WS2 L8 = L6 - round(L6 x L3)", ref.it196_line41(D(1001), D("0.5")), 500)
r = ref.it196(2025, D(300000), D(300000), D(60000), D(20000), D(0), D(0))
check("09 IT-196 line5 uncapped -> line41 removes all 60,000", r["line41"], 60000)
check("09 IT-196 line45 = property tax only", r["line45"], 20000)

# ---------------- 09 Form 8960 line 9b (07c with the 2026 Section 68 worksheet) ----------------
res =ref.compute({"year": 2026, "spouses": [{"workState": "NJ", "salary": 1500000,
                                               "withheld": {"nj": 60000}}, {"workState": "none"}],
                   "interest": 100000, "mortgageInterest": 30000})
vv = res["values"]
sa = ref.schedule_a(2026, D(vv["fed_agi"]), D(vv["fed_salt_deduction"]), D(30000), D(0))
l5a = D(60000) + D(vv["nj_ui_a"]) + D(vv["nj_tdi_a"]) + D(vv["nj_fli_a"])
alloc = D(vv["fed_salt_deduction"]) * D(100000) / D(vv["fed_agi"])   # no property tax: all 5e is income tax
w9 = min(D(vv["fed_agi"]) - 768700, sa["pre68"]) * D("0.054")
want9b = ref.rhu(alloc - w9 * ref.rhu(alloc / sa["pre68"], 3))
check("09 8960 2026 Section 68 worksheet line9b", res["detail"]["f8960_line9b"], want9b)
check("09 8960 2026 Section 68 worksheet reduces 9b", res["detail"]["f8960_line9b"] < ref.rhu(alloc), True)

# ---------------- 09 NJ property tax eligibility (line 29 > 20,000) ----------------
v = hh(2025, ("NJ", 20000), propertyTax=5000)
check("09 NJ prop: line29 = 20,000 not eligible (deduction)", v["nj_property_deduction"], 0)
check("09 NJ prop: line29 = 20,000 not eligible (credit)", v["nj_property_credit"], 0)
v = hh(2025, ("NJ", 20001), propertyTax=5000)
check("09 NJ prop: line29 = 20,001 eligible", v["nj_property_deduction"] + v["nj_property_credit"] > 0, True)
v = hh(2026, ("NJ", 150000), propertyTax=18000)
check("09 NJ prop: Worksheet H deduction capped 15,000", v["nj_property_deduction"], 15000)
check("09 NJ prop: Worksheet H uses deduction", v["nj_uses_property_deduction"], True)

# ---------------- 09 payroll wage bases (gross salary) ----------------
v = ref.compute({"year": 2026, "spouses": [
    {"workState": "NJ", "salary": 40000, "k401": 10000, "healthPremiums": 5000},
    {"workState": "NY", "salary": 50000, "k401": 10000, "healthPremiums": 5000}]})["values"]
check("09 NJ UI on gross 40,000", v["nj_ui_a"], int(ref.rhu(ref.rhu(D(40000) * D("0.003825"), 2) + ref.rhu(D(40000) * D("0.000425"), 2))))
check("09 NJ TDI on gross 40,000", v["nj_tdi_a"], int(ref.rhu(D(40000) * D("0.0019"))))
check("09 NJ FLI on gross 40,000", v["nj_fli_a"], int(ref.rhu(D(40000) * D("0.0023"))))
check("09 NY PFL on gross 50,000", v["ny_pfl_b"], int(ref.rhu(D(50000) * D("0.00432"))))
check("09 NY DBL weekly cap", v["ny_sdi_b"], 31)

# ---------------- rounding, forfeit, clamp order (spec: General rounding rules, Federal rules, Validation and clamps) ----------------
def run(inp):
    return ref.compute(inp)


# item 1: totals rounded once
v = hh(2025, ("NJ", 50000), interest=D("0.4"), ordDividends=D("0.4"), stGains=D("100.4"), ltGains=D("100.4"))
check("rounding investment_income = round(raw sum 201.6)", v["investment_income"], 202)
check("rounding gross_income = round(raw sum)", v["gross_income"], 50202)
check("rounding NJ line 19 = round(st + lt) (line29 = 50,000 + 0 + 0 + 201)", v["nj_gross_income"], 50201)
w = ({"fed": D("1000.4"), "nj": D("3000.3")}, {"fed": D("1000.4"), "nj": D("3000.3")})
v = hh(2025, ("NJ", 100000), propertyTax=20000, mortgageInterest=20000, withheld=w)
check("rounding fed_withheld = round(2,000.80)", v["fed_withheld"], 2001)
check("rounding fed_balance uses reported withholding",
      v["fed_balance"], v["fed_total_tax"] - 2001 - v["fed_addl_medicare_withheld"])
check("rounding nj_withheld = round(6,000.60)", v["nj_withheld"], 6001)
check("rounding nj_balance = tax - reported withheld", v["nj_balance"], v["nj_total_tax"] - 6001)
# Sch A 5a = round(6,000.60 + NJ contributions 165.62 + 18.40 + 230 + 330 = 6,744.62) = 6,745; + 20,000
check("rounding Sch A 5a rounds the total once", v["fed_salt_deduction"], 26745)
# spec: General rounding rules and Outputs: form lines round the raw sum; per-spouse keys are
# each round(own raw) and may differ from the line total by $1.
v = hh(2025, ("NJ", D("50000.4")), ("NJ", D("50000.4")))
check("rounding fed_wages = round(100,000.80)", v["fed_wages"], 100001)
check("display keys fed_wages_a = round(A raw)", v["fed_wages_a"], 50000)
check("display keys fed_wages_b = round(B raw), not total - A", v["fed_wages_b"], 50000)
check("rounding NJ line 15 rounded once (line29)", v["nj_gross_income"], 100001)
check("display keys nj_wages_a = round(A raw)", v["nj_wages_a"], 50000)
check("display keys nj_wages_b = round(B raw)", v["nj_wages_b"], 50000)
v = hh(2025, ("NY", D("50000.4")), ("NY", D("50000.4")))
check("rounding IT-203 NY column = round(raw NY wages 100,000.80)", v["ny_source_income"], 100001)
check("display keys ny_source_wages_a/b each round(own raw)", (v["ny_source_wages_a"], v["ny_source_wages_b"]) == (50000, 50000), True)
check("rounding NJ-COJ line 1 = min(NY column, round(raw NJ wages of NY workers))", v["nj_income_taxed_by_ny"], 100001)
check("rounding NY column never exceeds federal wages", v["ny_source_income"] <= v["fed_wages"], True)
# NY worker plus NJ worker: NY column counts only the NY spouse, rounded from raw
v = hh(2025, ("NY", D("60000.5")), ("NJ", D("40000.5")))
check("rounding NY column = round(60,000.50)", v["ny_source_income"], 60001)
check("rounding fed_wages = round(100,001.00)", v["fed_wages"], 100001)
check("display keys display fed_wages_b = round(40,000.50)", v["fed_wages_b"], 40001)
check("rounding NJ-COJ line 1 = 60,001", v["nj_income_taxed_by_ny"], 60001)
# Health premiums are NJ wages but not NY (box 1) wages, so the NY column is the smaller side of the min
inp = {"year": 2025, "spouses": [{"workState": "NY", "salary": D("70000.30"), "healthPremiums": D("2000.10")},
                                 {"workState": "NY", "salary": D("30000.30"), "healthPremiums": D("1000.10")}]}
v = ref.compute(inp)["values"]
check("rounding NY column = round(97,000.40)", v["ny_source_income"], 97000)
check("rounding NJ-COJ line 1 = min(97,000, round(100,000.60))", v["nj_income_taxed_by_ny"], 97000)
check("rounding NJ line 15 = round(100,000.60)", v["nj_gross_income"], 100001)


# spec: Invariants: swapping spouses (and dcfsa.spouse) leaves every household-level value identical
def _swap(inp):
    out = dict(inp)
    out["spouses"] = [inp["spouses"][1], inp["spouses"][0]]
    out["dcfsa"] = {"amount": inp["dcfsa"]["amount"], "spouse": 1 - inp["dcfsa"]["spouse"]}
    return out


def _cents(rng, lo, hi):
    return D(rng.randint(int(lo * 100), int(hi * 100))) / 100


def _rand_household(rng):
    sp = []
    for _ in range(2):
        ws = rng.choice(["NY", "NJ", "NY", "NJ", "none"])
        sal = _cents(rng, 1000, 450000) if ws != "none" else D(0)
        wh = {}
        for j in ("fed", "ny", "nj"):
            wh[j] = None if rng.random() < 0.5 else _cents(rng, 0.01, 40000)
        sp.append({"workState": ws, "salary": sal, "k401": _cents(rng, 0.01, 24000),
                   "healthPremiums": _cents(rng, 0.01, 9000), "withheld": wh})
    qd_ord = _cents(rng, 0.01, 30000)
    return {"year": rng.choice([2025, 2026]), "spouses": sp,
            "dcfsa": {"amount": _cents(rng, 0.01, 8000) if rng.random() < 0.5 else D(0),
                      "spouse": rng.randint(0, 1)},
            "dependents": [{"age": rng.randint(0, 23), "student": rng.random() < 0.5}
                           for _ in range(rng.randint(0, 4))],
            "childcare": _cents(rng, 0.01, 15000), "interest": _cents(rng, 0.01, 20000),
            "ordDividends": qd_ord, "qualDividends": _cents(rng, 0.01, float(qd_ord)),
            "stGains": _cents(rng, 0.01, 20000), "ltGains": _cents(rng, 0.01, 60000),
            "donations": _cents(rng, 0.01, 30000), "propertyTax": _cents(rng, 0.01, 25000),
            "mortgageInterest": _cents(rng, 0.01, 40000)}


import random  # noqa: E402

_rng = random.Random(20261209)
_swap_bad = []
N_SWAP = 400
for _n in range(N_SWAP):
    _inp = _rand_household(_rng)
    _v1 = ref.compute(_inp)["values"]
    _v2 = ref.compute(_swap(_inp))["values"]
    for _k, _x in _v1.items():
        if _k.endswith("_a"):
            _y = _v2[_k[:-2] + "_b"]
        elif _k.endswith("_b"):
            _y = _v2[_k[:-2] + "_a"]
        else:
            _y = _v2[_k]
        if _x != _y:
            _swap_bad.append("#%d %s: %s vs %s" % (_n, _k, _x, _y))
check("invariant spouse swap: %d seeded households, all values identical (first: %s)"
      % (N_SWAP, _swap_bad[:1]), len(_swap_bad), 0)

# items 3 and 9: assumed withholding floored at 0 (EIC household with negative tax)
v = hh(2025, ("NJ", 40000), deps=(5, 8), interest=1000)
check("withholding fed_total_tax negative here", v["fed_total_tax"] < 0, True)
check("withholding assumed fed_withheld floored at 0", v["fed_withheld"], 0)
check("withholding fed_balance = refund", v["fed_balance"], v["fed_total_tax"] - v["fed_addl_medicare_withheld"])
check("withholding nj_total_tax negative here", v["nj_total_tax"] < 0, True)
check("withholding assumed nj_withheld floored at 0", v["nj_withheld"], 0)
check("withholding nj_balance = refund", v["nj_balance"], v["nj_total_tax"])

# item 3: QDCGT keeps cents on lines 22/23/24; line 22 TCW 33,828.44 + line 18 0.15 = 33,828.59 -> 33,829
qw = ref.qdcgt(2025, D(200003), D(1), D(0))
check("fed QDCGT line22 keeps cents", qw[22], D("33828.44"))
check("fed QDCGT line24 keeps cents", qw[24], D("33828.66"))
check("fed QDCGT line25 rounded once", qw[25], 33829)
qw = ref.qdcgt(2025, D(60000), D(1), D(0))
check("fed QDCGT Table line22 is whole dollars", qw[22], ref.fed_tax(2025, 59999))

# item 4: gift line whole dollars first, floor keeps cents: round(1,000 - 500.505) = 499 (not 500)
check("fed 2026 charity floor",
      ref.schedule_a(2026, D(100101), D(0), D(0), D("1000.4"))["charity"], 499)

# item 5: FSA forfeiture
inp = {"year": 2025, "spouses": [{"workState": "NJ", "salary": 80000}, {"workState": "NJ", "salary": 60000}],
       "dcfsa": {"amount": 5000, "spouse": 0}, "dependents": [{"age": 5}], "childcare": 3000}
res = run(inp)
FW = "Dependent care FSA above your childcare costs is treated as forfeited"
check("DCFSA forfeit forfeit warning", FW in res["warnings"], True)
check("DCFSA forfeit line 14 = 2,000", res["detail"]["form2441_part3"][14], 2000)
check("DCFSA forfeit line 26 = 0", res["detail"]["line1e"], 0)
check("DCFSA forfeit FSA still out of SS wages", res["values"]["ss_a"], int(ref.rhu(D(75000) * D("0.062"))))
inp["dependents"] = [{"age": 14}]
res = run(inp)
check("DCFSA forfeit no child under 13: whole FSA forfeited", res["detail"]["form2441_part3"][14], 5000)
check("DCFSA forfeit no child under 13: warning", FW in res["warnings"], True)
check("DCFSA forfeit no child under 13: fed_wages = box 1", res["values"]["fed_wages"], 135000)
inp["dependents"], inp["childcare"] = [{"age": 5}], 12000
check("DCFSA forfeit no forfeit, no warning", FW in run(inp)["warnings"], False)

# items 5-6: line 26 from the earned-income limit belongs to the FSA spouse and is NY source if NY worker
res = run({"year": 2025, "spouses": [{"workState": "NY", "salary": 80000}, {"workState": "NJ", "salary": 3000}],
           "dcfsa": {"amount": 5000, "spouse": 0}, "dependents": [{"age": 5}], "childcare": 12000})
vv = res["values"]
check("DCFSA forfeit earned-income limit line 26 = 2,000", res["detail"]["line1e"], 2000)
check("line 26 fed_wages_a includes line 26", vv["fed_wages_a"], 77000)
check("line 26 fed_wages_b", vv["fed_wages_b"], 3000)
check("line 26 ny_source_wages_a includes line 26", vv["ny_source_wages_a"], 77000)
check("line 26 ny_source_income includes line 26", vv["ny_source_income"], 77000)
check("line 26 nj_income_taxed_by_ny includes line 26", vv["nj_income_taxed_by_ny"], 77000)
check("line 26 NJ wages A unchanged (FSA is NJ wages)", vv["nj_wages_a"], 80000)

# item 7: IT-216 earned income includes line 1e (A box 1 1,000 + 1e 4,000 = 5,000 -> WS1 line 14 = 3,000 - 5,000)
res = run({"year": 2025, "spouses": [{"workState": "NY", "salary": 6000}, {"workState": "NJ", "salary": 80000}],
           "dcfsa": {"amount": 5000, "spouse": 0}, "dependents": [{"age": 5}], "childcare": 12000})
check("earned income Form 2441 uses box 1 without 1e (line 26 = 4,000)", res["detail"]["line1e"], 4000)
check("earned income IT-216 WS1 earned income includes 1e", res["detail"]["it216"]["ws1_14"], -2000)

# item 8: clamp order health -> FSA -> 401(k)
res = run({"year": 2025, "spouses": [{"workState": "NJ", "salary": 10000, "k401": 5000, "healthPremiums": 6000},
                                     {"workState": "none"}], "dcfsa": {"amount": 3000, "spouse": 0},
           "dependents": [{"age": 5}], "childcare": 10000})
check("salary clamp health cut first: SS wages 5,000", res["values"]["ss_a"], 310)
check("salary clamp box 1 = 0, so all 3,000 FSA is line 26", res["values"]["fed_wages_a"], 3000)
check("salary clamp warning", any("exceed salary" in x for x in res["warnings"]), True)
res = run({"year": 2025, "spouses": [{"workState": "NJ", "salary": 10000, "k401": 8000, "healthPremiums": 1000},
                                     {"workState": "none"}], "dcfsa": {"amount": 4000, "spouse": 0},
           "dependents": [{"age": 5}], "childcare": 10000})
check("salary clamp then FSA: SS wages 8,000", res["values"]["ss_a"], 496)
check("salary clamp then FSA: take_home = gross - tax - (0 + 2,000 + 8,000)",
      res["values"]["take_home"], 10000 - res["values"]["total_tax"] - 10000)

# ---------------- source audit findings (spec: New Jersey resident rules, Federal rules) ----------------
# item 1: every filing-status-2 row of the official NJ-1040 Tax Table (parsed from the 2025 and 2026
# instruction PDFs into nj_table_<year>.json), checked at both row ends; 0 mismatches required.
import json  # noqa: E402
_here = os.path.dirname(os.path.abspath(__file__))
for y in (2025, 2026):
    rows = json.load(open(os.path.join(_here, "nj_table_%d.json" % y)))["rows"]
    check("NJ table %s NJ table has 2,000 contiguous $50 rows" % y,
          [r[:2] for r in rows] == [[lo, lo + 50] for lo in range(0, 100000, 50)], True)
    bad = [(lo, int(ref.nj_tax(lo)), int(ref.nj_tax(D(hi) - D("0.01"))), tax) for lo, hi, tax in rows
           if not (ref.nj_tax(lo) == tax and ref.nj_tax(D(hi) - D("0.01")) == tax)]
    check("NJ table %s NJ table mismatches (first: %s)" % (y, bad[:3]), len(bad), 0)
    check("NJ table %s official row 70,100-70,150 = 1,299" % y, dict((r[0], r[2]) for r in rows)[70100], 1299)
check("NJ table nj_tax 70,100 = 1,299 (cumulative, not 1,154.50)", ref.nj_tax(70100), 1299)
check("NJ table nj_tax 79,950 = 1,644", ref.nj_tax(79950), 1644)
check("NJ table rate schedule unchanged at 100,000", ref.nj_tax(100000), ref.rhu(D(100000) * D("0.05525") - D(2775)))

# item 2: NJ EITC = 40% of the federal EIC, no flat no-child amount (phase-in: EIC 384 -> 153.60 -> 154)
for y in (2025, 2026):
    v = hh(y, ("NJ", 5000))
    check("NJ EITC %s no-child phase-in fed EIC" % y, v["fed_eitc"], 384)
    check("NJ EITC %s no-child NJ EITC = 40%% (not flat 260/266)" % y, v["nj_eitc"], 154)
    v = hh(y, ("NJ", 20000))
    check("NJ EITC %s no-child phase-out NJ EITC = round(0.4 x fed)" % y, v["nj_eitc"],
          ref.rhu(D(v["fed_eitc"]) * D("0.4")))
check("NJ EITC flat amount removed from parameters",
      any("nj_eitc_no_child" in ref.PARAMS[y] for y in (2025, 2026)), False)

# item 3: Form 2441 Part II lines 4/5 include line 26 (A: box 1 1,000 + line 26 4,000 = 5,000, so
# line 6 = min(line 3 2,000, 5,000, 80,000) = 2,000); Part III lines 18/19 still use box 1 (line 26 = 4,000)
for y, rate_credit in ((2025, 400), (2026, 700)):
    res = run({"year": y, "spouses": [{"workState": "NY", "salary": 6000}, {"workState": "NJ", "salary": 80000}],
               "dcfsa": {"amount": 5000, "spouse": 0}, "dependents": [{"age": 5}], "childcare": 12000})
    check("Form 2441 %s Part III still on box 1 (line 26 = 4,000)" % y, res["detail"]["line1e"], 4000)
    check("Form 2441 %s Part II line 3 = 2,000" % y, res["detail"]["form2441_line3"], 2000)
    check("Form 2441 %s care credit on line 6 = 2,000 (box 1 only would give half)" % y,
          res["values"]["fed_care_credit"], rate_credit)
c = ref.form2441_credit(2025, D(85000), 1, D(12000), D(1000), D(80000), D(5000), D(0), (D(5000), D(80000)))
check("Form 2441 form2441_credit uses part2_earned for line 6", c[0], 400)
c = ref.form2441_credit(2025, D(85000), 1, D(12000), D(1000), D(80000), D(5000), D(0))
check("Form 2441 form2441_credit default (no part2_earned) = box 1", c[0], 200)

# item 4: Schedule 8812 line 21 = box 4 + box 6 (incl. Additional Medicare withheld) + Form 8959 line 7
# - Additional Medicare withheld (I8812 Additional Medicare Tax and RRTA Tax Worksheet lines 1-6)
pay = [{"ss": D("10918.20"), "med": D("3625.00"), "addl_wh": D("450.00")},
       {"ss": D("4960.00"), "med": D("1160.00"), "addl_wh": D("0")}]
check("8812 line 21 = round(21,113.20) + 720 - 450", ref.sch8812_line21(pay, D(720), D(450)), 21383)
check("8812 line 21 without Additional Medicare = boxes 4 + 6",
      ref.sch8812_line21([{"ss": D("1240"), "med": D("290"), "addl_wh": D("0")}], D(0), D(0)), 1530)
# Part II-B path through the engine (3 children, line 20 < line 17): line 21 = 1,240 + 290, EIC subtracted
v = hh(2025, ("NJ", 20000), deps=(2, 4, 6))
check("8812 Part II-B ACTC = min(17, max(20, 1,530 - EIC))", v["fed_actc"],
      min(5100, max(int(ref.rhu(D(17500) * D("0.15"))), max(0, 1530 - v["fed_eitc"]))))

# ---------------- spec: Federal rules: Schedule 8812 line 21 rounds the cent total once ----------------
# Each spouse 2,003.15: box 4 124.20 + box 6 29.05 = 153.25; per-spouse dollar rounding gives 153 + 153 = 306,
# one rounding of 306.50 gives 307. Interest 13,000 removes the EIC, so line 25 (307) beats line 20 (226).
for y in (2025, 2026):
    v = ref.compute({"year": y, "spouses": [{"workState": "NJ", "salary": "2003.15"},
                                            {"workState": "NY", "salary": "2003.15"}],
                     "dependents": [{"age": 2}, {"age": 4}, {"age": 6}], "interest": 13000})["values"]
    check("8812 line 21 %s no EIC (investment income over the limit)" % y, v["fed_eitc"], 0)
    check("8812 line 21 %s ACTC = line 21 = round(306.50) = 307, not 306" % y, v["fed_actc"], 307)
check("8812 line 21 box 6 rounded to the cent as one amount (Medicare + Additional Medicare withheld)",
      ref.sch8812_line21([{"ss": D("0"), "med": D("0"), "addl_wh": D("0"), "box6": D("3700.50")}], D(0), D(0)),
      3701)

# ---------------- Supported tax years and rules ported from the dropped 2024 cases ----------------
# Only 2025 and 2026 are supported; 2024 is rejected exactly like 2023 (same exception, same message).
_year_errors = {}
for _y in (2023, 2024, 2027):
    try:
        ref.compute({"year": _y})
        _year_errors[_y] = None
    except ValueError as e:
        _year_errors[_y] = str(e)
check("year 2023 rejected (ValueError)", _year_errors[2023] is not None, True)
check("year 2024 rejected exactly like 2023 (%s)" % _year_errors[2024], _year_errors[2024] == _year_errors[2023], True)
check("year 2027 rejected exactly like 2023", _year_errors[2027] == _year_errors[2023], True)
check("PARAMS holds only 2025 and 2026", sorted(ref.PARAMS) == [2025, 2026], True)
# Tax table limit is "less than 100,000": 100,000 itself uses the TCW (2025 row 1: x .22 - 10,172 = 11,828)
check("01-B TCW 2025 100,000 (table limit is 'less than 100,000')", ref.fed_tax(2025, 100000), 11828)
# AMT exemption phaseout: 2025 137,000 - .25 x (1,300,000 - 1,252,700) = 125,175; 2026 140,200 - .50 x 100,000 = 90,200
check("6251 2025 exemption at AMTI 1,300,000",
      ref.form6251(2025, D(1300000), D(0), D(0), False, None, D(0))["exemption"], 125175)
check("6251 2026 exemption at AMTI 1,100,000",
      ref.form6251(2026, D(1100000), D(0), D(0), False, None, D(0))["exemption"], 90200)
# AMT 26/28 breakpoint and the 2% subtraction (2025 239,100 / 4,782; 2026 244,500 / 4,890)
for y, brk, sub in ((2025, 239100, 4782), (2026, 244500, 4890)):
    check("6251 %d 26/28 breakpoint %d" % (y, brk), ref.amt_2628(y, D(brk)), D(brk) * D("0.26"))
    check("6251 %d 28%% minus %d" % (y, sub), ref.amt_2628(y, D(300000)), D(84000) - D(sub))
# IT-196 line 40: min(.8 x 60,000, .03 x (450,000 - 408,850)) = 1,234.50 -> line 40 = round(58,765.50)
check("IT-196 2025 line 40 threshold 408,850 (reduction 1,234.50)",
      ref.it196(2025, D(450000), D(450000), D(0), D(0), D(60000), D(0))["line40"], 58766)
# QDCGT 0% band top (2025 96,700; 2026 98,900)
for y, top in ((2025, 96700), (2026, 98900)):
    check("QDCGT %d 0%% top %d" % (y, top), ref.qdcgt(y, D(top), D(top), D(0))[25], 0)
    check("QDCGT %d 15%% starts above %d" % (y, top), ref.qdcgt(y, D(top + 100), D(top + 100), D(0))[25], 15)
# 401(k) above the elective deferral limit warns with the year's limit
for y, lim in ((2025, 23500), (2026, 24500)):
    res = run({"year": y, "spouses": [{"workState": "NJ", "salary": 80000, "k401": lim + 500}, {"workState": "none"}]})
    check("401(k) %d above the %d limit warns" % (y, lim), any(str(lim) in w for w in res["warnings"]), True)
# Dependent care FSA clamped to the 2025 limit of 5,000 (Form 2441 Part III line 12)
res = run({"year": 2025, "spouses": [{"workState": "NJ", "salary": 80000}, {"workState": "NJ", "salary": 60000}],
           "dcfsa": {"amount": 6000, "spouse": 0}, "dependents": [{"age": 5}], "childcare": 9000})
check("2441 2025 dependent care FSA clamped to 5,000", res["detail"]["form2441_part3"][12], 5000)
# 2025 has none of the 2026-only charity rules: no 0.5% floor, no non-itemizer deduction, no top-bracket limitation
v = hh(2025, ("NY", 300000), ("NJ", 200000), propertyTax=20000, mortgageInterest=30000, donations=5000)
check("2025 no charity floor: itemizer deducts the full 5,000", v["fed_charity_deduction"], 5000)
v = hh(2025, ("NJ", 60000), donations=1500)
check("2025 no non-itemizer donation deduction: standard 31,500", v["fed_std_deduction"], 31500)
check("2025 non-itemizer charity deduction 0", v["fed_charity_deduction"], 0)
v = hh(2025, ("NJ", 900000), mortgageInterest=40000, propertyTax=15000, donations=20000)
check("2025 no top-bracket itemized limitation: SALT floor 10,000 + 40,000 + 20,000", v["fed_itemized_total"], 70000)
# Social Security wage base (2025 176,100 x 6.2% = 10,918.20)
for sal in (176100, 250000):
    check("SS 2025 at salary %d = 10,918" % sal, hh(2025, ("NJ", sal))["ss_a"], 10918)
check("SS 2025 just below base", hh(2025, ("NJ", 176099))["ss_a"], int(ref.rhu(D(176099) * D("0.062"))))

# ---------------- spec: Validation and clamps, Wage definitions / research 12: payroll HSA ----------------
# Expected values below are hand arithmetic from research 12 (Table A limits, Table B payroll column, worked
# cases TC1-TC12) and the spec's HSA rules (Inputs, Validation and clamps, Wage definitions, Outputs); none is read back from ref.py.
def hsa_run(year, spouses, cov=None, **kw):
    sps = []
    for s in spouses:
        x = {"workState": s[0], "salary": s[1], "hsa": s[2] if len(s) > 2 else 0,
             "age55": s[3] if len(s) > 3 else False}
        if len(s) > 4:
            x.update(s[4])
        sps.append(x)
    inp = {"year": year, "spouses": sps}
    if cov is not None:
        inp["hsaCoverage"] = cov
    inp.update(kw)
    return inp


def hsa_cents(res):
    return [D(str(x)) for x in res["detail"]["hsa_counted"]]


HSA_SELF = {2025: 4300, 2026: 4400}       # research 12 Table A (Rev. Procs. 2024-25 / 2025-19)
HSA_FAMILY = {2025: 8550, 2026: 8750}
HSA_LIMIT_WARN = "HSA contributions above the"

# TC3 (2025): A NY 150,000, payroll HSA 8,550 (family); B NJ salary 0
v = run(hsa_run(2025, [("NY", 150000, 8550), ("NJ", 0)]))["values"]
check("12 TC3 box 1 = 150,000 - 8,550", v["fed_wages"], 141450)
check("12 TC3 SS = 141,450 x 6.2% = 8,769.90", v["ss_a"], 8770)
check("12 TC3 Medicare = 2,051.025 -> 2,051.03", v["medicare_a"], 2051)
check("12 TC3 federal AGI 141,450", v["fed_agi"], 141450)
check("12 TC3 IT-203 line 1 NY column 141,450", v["ny_source_income"], 141450)
check("12 TC3 NJ line 15 = 141,450 + 8,550", v["nj_wages_a"], 150000)
check("12 TC3 NJ gross income 150,000", v["nj_gross_income"], 150000)
check("12 TC3 NJ-COJ line 1 = min(141,450, 150,000)", v["nj_income_taxed_by_ny"], 141450)
check("12 TC3 NY PFL on gross, capped 354.53", v["ny_pfl_a"], 355)
check("12 TC3 hsa_a / hsa_total", (v["hsa_a"], v["hsa_b"], v["hsa_total"]), (8550, 0, 8550))
# TC5 (2026): SS wage base and Additional Medicare
v = run(hsa_run(2026, [("NY", 260000, 8750), ("none", 0)]))["values"]
check("12 TC5 SS capped 184,500 x 6.2% = 11,439", v["ss_a"], 11439)
check("12 TC5 Medicare 251,250 x 1.45% = 3,643.13", v["medicare_a"], 3643)
check("12 TC5 Additional Medicare withheld (251,250 - 200,000) x 0.9% = 461.25", v["fed_addl_medicare_withheld"], 461)
check("12 TC5 Form 8959 on 251,250: (251,250 - 250,000) x 0.9% = 11.25", v["fed_addl_medicare"], 11)
# TC9 (2025): NJ-COJ line 1 excludes the payroll HSA, line 2 keeps it
v = run(hsa_run(2025, [("NY", 120000, 4000), ("NJ", 80000)]))["values"]
check("12 TC9 NJ-COJ line 1 = min(116,000, 120,000)", v["nj_income_taxed_by_ny"], 116000)
check("12 TC9 NJ line 29 (COJ line 2) = 200,000", v["nj_gross_income"], 200000)
check("12 TC9 NY source 116,000", v["ny_source_income"], 116000)
check("12 TC9 NY income pct = 116,000 / 196,000", v["ny_income_pct"], float(ref.rhu(D(116000) / D(196000), 4)))
# TC10 (2025): NJ payroll contributions on gross salary, FICA on salary - HSA
v = run(hsa_run(2025, [("none", 0), ("NJ", 40000, 4000)]))["values"]
check("12 TC10 NJ UI+WF 40,000 x 0.425% = 170.00", v["nj_ui_b"], 170)
check("12 TC10 NJ TDI 40,000 x 0.23% = 92.00", v["nj_tdi_b"], 92)
check("12 TC10 NJ FLI 40,000 x 0.33% = 132.00", v["nj_fli_b"], 132)
check("12 TC10 SS 36,000 x 6.2% = 2,232", v["ss_b"], 2232)
check("12 TC10 Medicare 36,000 x 1.45% = 522", v["medicare_b"], 522)
check("12 TC10 NJ line 15 = 36,000 + 4,000", v["nj_wages_b"], 40000)
check("12 TC10 box 1 = 36,000", v["fed_wages_b"], 36000)
# TC11 (2025): clamp order HSA, health, FSA, 401(k). Salary 10,000; health 6,000; FSA 3,000; 401(k) 2,000; HSA 2,000
res = run(hsa_run(2025, [("NJ", 10000, 2000, False, {"healthPremiums": 6000, "k401": 2000}), ("none", 0)],
                  dcfsa={"amount": 3000, "spouse": 0}))
v = res["values"]
check("12 TC11 HSA cut to 0 first", v["hsa_a"], 0)
check("12 TC11 SS wages = 10,000 - 5,000 - 3,000 = 2,000", v["ss_a"], 124)
check("12 TC11 Medicare on 2,000", v["medicare_a"], 29)
check("12 TC11 NJ wages = 10,000 - 2,000 401(k)", v["nj_wages_a"], 8000)
check("12 TC11 box 1 = 0 (FSA forfeited, no child)", v["fed_wages_a"], 0)
check("12 TC11 take_home = gross - tax - (2,000 + 5,000 + 3,000 + 0)", v["take_home"], 10000 - v["total_tax"] - 10000)
check("12 TC11 salary clamp warning names HSA first", any("reduced (HSA, then health" in w for w in res["warnings"]), True)
# TC1 pattern (Pub 969 example) with 2025 limits: family 8,550, A 58 (catch-up 1,000), B 53: household cap 9,550
r = run(hsa_run(2025, [("NJ", 100000, 5550, True), ("NJ", 100000, 4000)]))
check("12 TC1 2025 A 5,550 / B 4,000 within limit", hsa_cents(r), [D(5550), D(4000)])
check("12 TC1 2025 no limit warning", any(HSA_LIMIT_WARN in w for w in r["warnings"]), False)
r = run(hsa_run(2025, [("NJ", 100000, 9550, True), ("NJ", 100000, 0)]))
check("12 TC1 2025 A 9,550 / B 0 within limit", hsa_cents(r), [D(9550), D(0)])
r = run(hsa_run(2025, [("NJ", 100000, 9551, True), ("NJ", 100000, 0)]))
check("12 TC1 2025 A 9,551 -> 9,550", hsa_cents(r), [D(9550), D(0)])
# TC2: both 55+, family: household cap 10,550 / 10,750; B alone 55+ capped at family + 1,000
for y in (2025, 2026):
    F = HSA_FAMILY[y]
    half = D(F) / 2 + 1000
    r = run(hsa_run(y, [("NJ", 150000, half, True), ("NY", 150000, half, True)]))
    check("12 TC2 %d both 55+ household cap %d" % (y, F + 2000), sum(hsa_cents(r)), F + 2000)
    check("12 TC2 %d no warning at the cap" % y, any(HSA_LIMIT_WARN in w for w in r["warnings"]), False)
    r = run(hsa_run(y, [("NJ", 150000, 0, True), ("NY", 150000, F + 1000, True)]))
    check("12 TC2 %d A 0, B alone 55+: %d allowed" % (y, F + 1000), hsa_cents(r), [D(0), D(F + 1000)])
    r = run(hsa_run(y, [("NJ", 150000, 0, True), ("NY", 150000, F + 1001, True)]))
    check("12 TC2 %d A 0, B %d -> %d (catch-up not shared)" % (y, F + 1001, F + 1000), hsa_cents(r), [D(0), D(F + 1000)])
    check("12 TC2 %d limit warning" % y, any(HSA_LIMIT_WARN in w for w in r["warnings"]), True)
# TC8 adapted to payroll only (2026, both 55+): A 6,000 + B 4,000 = 10,000 <= 10,750, within limit
r = run(hsa_run(2026, [("NY", 90000, 6000, True), ("NJ", 90000, 4000, True)]))
check("12 TC8 payroll split within limit", hsa_cents(r), [D(6000), D(4000)])

# Limit pins (TC12 extended): each year x coverage x age55, at limit - 1, limit, limit + 1 (spouse A contributes)
for y in (2025, 2026):
    for cov, base_lim in (("self", HSA_SELF[y]), ("family", HSA_FAMILY[y])):
        for a55 in (False, True):
            lim = base_lim + (1000 if a55 else 0)
            for d_ in (-1, 0, 1):
                r = run(hsa_run(y, [("NJ", 120000, lim + d_, a55), ("NY", 80000)], cov))
                want = min(lim + d_, lim)
                check("12 pin %d %s age55=%s hsa %d -> %d" % (y, cov, a55, lim + d_, want), hsa_cents(r)[0], want)
                check("12 pin %d %s age55=%s hsa %d warning" % (y, cov, a55, lim + d_),
                      any(HSA_LIMIT_WARN in w for w in r["warnings"]), d_ > 0)
                v = r["values"]
                check("12 pin %d %s age55=%s hsa %d box 1" % (y, cov, a55, lim + d_), v["fed_wages_a"], 120000 - want)
    # self-only is per spouse, not pooled: both at the self limit together exceed nothing
    r = run(hsa_run(y, [("NJ", 120000, HSA_SELF[y]), ("NJ", 120000, HSA_SELF[y])], "self"))
    check("12 %d self-only limit per spouse (both at %d kept)" % (y, HSA_SELF[y]), hsa_cents(r), [D(HSA_SELF[y])] * 2)
    # hsaCoverage missing = family
    r = run(hsa_run(y, [("NJ", 120000, HSA_FAMILY[y] + 1), ("none", 0)]))
    check("12 %d missing hsaCoverage = family" % y, hsa_cents(r)[0], HSA_FAMILY[y])

# Family proportional clamp (spec: Validation and clamps), cent rounding half-up
r = run(hsa_run(2025, [("NJ", 100000, 1), ("NJ", 100000, 9999)]))
# spec: Validation and clamps: tot 10,000 > 8,550; smaller A 1 x 0.855 = 0.855 -> 0.86, larger B = 8,550 - 0.86 = 8,549.14
# (item 4 alone would give 8,549.145 -> 8,549.15 and a total of 8,550.01)
check("12 HSA limit family split A 0.86, B 8,550 - 0.86 = 8,549.14", hsa_cents(r), [D("0.86"), D("8549.14")])
check("12 family split display hsa_a = round(0.86)", r["values"]["hsa_a"], 1)
check("12 HSA limit family split hsa_total = 8,550.00", r["values"]["hsa_total"], 8550)
check("12 family split box 1 = 200,000 - 8,550.00", r["values"]["fed_wages"], 191450)
# spec: Validation and clamps example (2025): b 4,300 and 6,644: smaller 4,300 x 8,550 / 10,944 = 3,359.375 -> 3,359.38,
# larger 8,550 - 3,359.38 = 5,190.62 (rounding both shares would give 5,190.625 -> 5,190.63, total 8,550.01); both orders
for _ab in ((4300, 6644), (6644, 4300)):
    r = run(hsa_run(2025, [("NJ", 100000, _ab[0]), ("NY", 100000, _ab[1])]))
    _w = [D("3359.38"), D("5190.62")] if _ab[0] == 4300 else [D("5190.62"), D("3359.38")]
    check("12 HSA limit example %d / %d -> %s" % (_ab[0], _ab[1], _w), hsa_cents(r), _w)
    check("12 HSA limit example total 8,550.00 (not 8,550.01)", sum(hsa_cents(r)), D("8550.00"))
    check("12 HSA limit family: one warning per household",
          sum(1 for w in r["warnings"] if HSA_LIMIT_WARN in w), 1)
# equal basic contributions -> familyLimit / 2 each
r = run(hsa_run(2026, [("NJ", 100000, D("5000.01")), ("NY", 100000, D("5000.01"))]))
check("12 HSA limit equal b -> 4,375 each", hsa_cents(r), [D(4375), D(4375)])
# "self": one warning per reduced spouse
r = run(hsa_run(2025, [("NJ", 100000, 5000), ("NY", 100000, 5000)], "self"))
check("12 HSA limit self: two reduced spouses -> two warnings", sum(1 for w in r["warnings"] if HSA_LIMIT_WARN in w), 2)
r = run(hsa_run(2025, [("NJ", 100000, 5000), ("NY", 100000, 100)], "self"))
check("12 HSA limit self: one reduced spouse -> one warning", sum(1 for w in r["warnings"] if HSA_LIMIT_WARN in w), 1)
# hsaCoverage other than "self" is family; age55 only when exactly true
r = run(hsa_run(2025, [("NJ", 100000, 8551), ("none", 0)], "Self"))
check("12 HSA limit hsaCoverage 'Self' -> family (8,550)", hsa_cents(r)[0], 8550)
r = run(hsa_run(2025, [("NJ", 100000, 5000), ("none", 0)], "bogus"))
check("12 HSA limit hsaCoverage 'bogus' -> family (5,000 kept)", hsa_cents(r)[0], 5000)
for _t in ("true", 1, "yes"):
    r = run(hsa_run(2025, [("NJ", 100000, 9550, _t), ("none", 0)]))
    check("12 HSA limit age55 %r is not true: 9,550 -> 8,550" % (_t,), hsa_cents(r)[0], 8550)
r = run(hsa_run(2025, [("NJ", 100000, 9550, True), ("none", 0)]))
check("12 HSA limit age55 true: 9,550 kept", hsa_cents(r)[0], 9550)
r = run(hsa_run(2025, [("NJ", 100000, 3000), ("NJ", 100000, 7001)]))
# tot 10,001: smaller A 3,000 x 8,550 / 10,001 = 2,564.7435... -> 2,564.74; B = 8,550 - 2,564.74 = 5,985.26
check("12 family split 3,000 / 7,001", hsa_cents(r), [D("2564.74"), D("5985.26")])
r = run(hsa_run(2026, [("NJ", 100000, 9000, True), ("NY", 100000, 3000)]))
# k_A 1,000, b_A 8,000, b_B 3,000, tot 11,000: smaller b_B' = 2,386.3636... -> 2,386.36, b_A' = 8,750 - 2,386.36 = 6,363.64
check("12 family split with catch-up: A 7,363.64, B 2,386.36", hsa_cents(r), [D("7363.64"), D("2386.36")])
check("12 family split with catch-up warning", any(HSA_LIMIT_WARN in w for w in r["warnings"]), True)
r = run(hsa_run(2026, [("NJ", 100000, 6000, True), ("NY", 100000, 6000, True)]))
check("12 family split both 55+: 5,375 each (10,750)", hsa_cents(r), [D(5375), D(5375)])
r = run(hsa_run(2026, [("NJ", 100000, 500, True), ("NY", 100000, 9000)]))
# k_A = min(500, 1,000) = 500, b_A 0; b_B 9,000 > 8,750 alone: B' = 8,750
check("12 catch-up only up to own contribution: A 500, B 8,750", hsa_cents(r), [D(500), D(8750)])

# HSA on a non-working spouse is forced to 0 (and frees the family limit for the other spouse)
r = run(hsa_run(2025, [("NJ", 100000, 8550), ("none", 0, 5000)]))
check("12 none-spouse HSA forced to 0", hsa_cents(r), [D(8550), D(0)])
check("12 none-spouse HSA warning", any("HSA through payroll needs a salary" in w for w in r["warnings"]), True)
check("12 none-spouse: A keeps full family limit (no limit warning)", any(HSA_LIMIT_WARN in w for w in r["warnings"]), False)
r = run(hsa_run(2025, [("NJ", 100000, 3000), ("NJ", 0, 3000)]))
check("12 salary-0 spouse HSA forced to 0", hsa_cents(r), [D(3000), D(0)])
check("12 salary-0 spouse: no NJ wages", r["values"]["nj_wages_b"], 0)
r = run(hsa_run(2025, [("none", 50000, 3000), ("none", 0)]))
check("12 none with salary: salary and HSA both ignored", (r["values"]["hsa_total"], r["values"]["fed_wages"]), (0, 0))
r = run(hsa_run(2025, [("NJ", 50000, -10), ("none", 0)]))
check("12 negative HSA -> 0", r["values"]["hsa_a"], 0)

# Salary clamp order and legal clamp first (spec: Validation and clamps)
r = run(hsa_run(2025, [("NJ", 3000, 4000), ("none", 0)], "self"))
check("12 salary clamp: HSA 4,000 over salary 3,000 -> 3,000", hsa_cents(r)[0], 3000)
check("12 salary clamp: box 1 0, SS 0", (r["values"]["fed_wages"], r["values"]["ss_a"]), (0, 0))
r = run(hsa_run(2025, [("NJ", 10000, 2000, False, {"healthPremiums": 9000}), ("none", 0)]))
check("12 salary clamp: HSA cut before health (HSA 1,000)", hsa_cents(r)[0], 1000)
check("12 salary clamp: health kept, SS wages 0", r["values"]["ss_a"], 0)
r = run(hsa_run(2025, [("NJ", 3000, 8550), ("NJ", 100000, 8550)]))
# legal clamp first: tot 17,100 > 8,550 -> 4,275 each; then A's salary clamp -> 3,000. B keeps 4,275 (not 6,329.22)
check("12 legal clamp before salary clamp: A 3,000, B 4,275", hsa_cents(r), [D(3000), D(4275)])
r = run(hsa_run(2025, [("NJ", 5000, 6000), ("none", 0)], "self"))
check("12 legal then salary: 6,000 -> 4,300 (fits salary 5,000)", hsa_cents(r)[0], 4300)

# Payroll HSA pushes wages across the EIC ranges: fed_eitc = official EIC Table at box 1 (oracle rows)
def _eic_oracle(year, n, amount):
    rows = json.load(open(os.path.join(ORACLE, "eic-%d.json" % year)))["rows"]
    for row in rows:
        if row["at_least"] <= amount < row["less_than"]:
            c = row["mfj"][min(n, 3)]
            if isinstance(c, dict):
                return c["credit_below_split"] if amount < c["split_at"] else c["credit_at_or_above_split"]
            return c
    return 0


for y in (2025, 2026):
    pp = ref.PARAMS[y]
    for n in range(4):
        for T in (pp["eic_earned_amt"][n], pp["eic_start"][n], pp["eic_complete"][n] - 1, pp["eic_complete"][n]):
            v = run(hsa_run(y, [("NJ", T + 1500, 1500), ("none", 0)],
                            dependents=[{"age": 2 + 4 * i} for i in range(n)]))["values"]
            check("12 EIC %d %d kids: box 1 %d after HSA" % (y, n, T), v["fed_wages"], T)
            check("12 EIC %d %d kids: EIC at box 1 %d = table %d" % (y, n, T, _eic_oracle(y, n, T)),
                  v["fed_eitc"], _eic_oracle(y, n, T))

# NJ wages and NJ / NY payroll contributions are identical with and without HSA (spec: Wage definitions)
NJ_SAME = ["nj_wages_a", "nj_wages_b", "nj_gross_income", "nj_exemptions", "nj_ui_a", "nj_ui_b", "nj_tdi_a",
           "nj_tdi_b", "nj_fli_a", "nj_fli_b", "ny_sdi_a", "ny_sdi_b", "ny_pfl_a", "ny_pfl_b"]
for y in (2025, 2026):
    for wsA, wsB in (("NY", "NY"), ("NY", "NJ"), ("NJ", "NJ"), ("NY", "none"), ("NJ", "none")):
        for salA, salB in ((30000, 20000), (150000, 90000), (400000, 250000)):
            sb = salB if wsB != "none" else 0
            base_inp = hsa_run(y, [(wsA, salA, 0, False, {"k401": 5000, "healthPremiums": 2000}),
                                   (wsB, sb, 0, False, {"healthPremiums": 1000})], interest=1500)
            with_inp = hsa_run(y, [(wsA, salA, 4000, True, {"k401": 5000, "healthPremiums": 2000}),
                                   (wsB, sb, 3500, False, {"healthPremiums": 1000})], interest=1500)
            v0, v1 = run(base_inp)["values"], run(with_inp)["values"]
            diff = [k for k in NJ_SAME if v0[k] != v1[k]]
            check("12 NJ wages and state payroll unchanged by HSA %d %s/%s %d/%d (diff: %s)"
                  % (y, wsA, wsB, salA, sb, diff), len(diff), 0)
            check("12 HSA lowers federal wages %d %s/%s %d/%d" % (y, wsA, wsB, salA, sb),
                  v0["fed_wages"] - v1["fed_wages"], 4000 + (3500 if wsB != "none" else 0))

# Explicit hsa 0 / age55 false / hsaCoverage = missing fields (spec: Invariants: same results)
for y in (2025, 2026):
    a = ref.compute({"year": y, "spouses": [{"workState": "NY", "salary": 123456.78}, {"workState": "NJ", "salary": 54321}],
                     "dependents": [{"age": 4}], "childcare": 6000, "interest": 300})["values"]
    b = ref.compute({"year": y, "hsaCoverage": "self",
                     "spouses": [{"workState": "NY", "salary": 123456.78, "hsa": 0, "age55": True},
                                 {"workState": "NJ", "salary": 54321, "hsa": 0, "age55": False}],
                     "dependents": [{"age": 4}], "childcare": 6000, "interest": 300})["values"]
    check("12 %d hsa 0 explicit == missing" % y, a == b, True)
    check("12 %d hsa keys 0 when no HSA" % y, (a["hsa_a"], a["hsa_b"], a["hsa_total"]), (0, 0, 0))

# hsa_total = round(raw sum); per-spouse keys each round(own raw) (spec: Outputs)
v = run(hsa_run(2025, [("NJ", 50000, D("100.5")), ("NJ", 50000, D("100.5"))]))["values"]
check("12 hsa_a/hsa_b = round(100.50) each, total = round(201.00)", (v["hsa_a"], v["hsa_b"], v["hsa_total"]), (101, 101, 201))
v = run(hsa_run(2025, [("NJ", 50000, D("100.4")), ("NJ", 50000, D("100.4"))]))["values"]
check("12 hsa_total = round(200.80) = 201 (not 100 + 100)", (v["hsa_a"], v["hsa_b"], v["hsa_total"]), (100, 100, 201))
check("12 take_home subtracts HSA (round of raw)", v["take_home"],
      int(ref.rhu(D(100000) - v["total_tax"] - D("200.8"))))

# NJ "Dependents Attending Colleges" (research 04 p.7): under 22, full-time; no minimum age
for _age, _want in ((5, 4500), (12, 4500), (16, 4500), (21, 4500), (22, 3500)):
    v = ref.compute({"year": 2025, "spouses": [{"workState": "NJ", "salary": 50000}, {"workState": "none"}],
                     "dependents": [{"age": _age, "student": True}]})["values"]
    check("04 NJ college exemption student age %d: 2,000 + 1,500%s" % (_age, " + 1,000" if _want == 4500 else ""),
          v["nj_exemptions"], _want)

# Spouse swap symmetry with hsa, age55 and hsaCoverage (spec: Invariants), own seed
_rng = random.Random(20261212)
_swap_bad = []
N_HSA_SWAP = 300
for _n in range(N_HSA_SWAP):
    _inp = _rand_household(_rng)
    _inp["year"] = _rng.choice([2025, 2026])
    _inp["hsaCoverage"] = _rng.choice(["family", "self"])
    for _s in _inp["spouses"]:
        _s["hsa"] = _cents(_rng, 0, 11000) if _rng.random() < 0.8 else D(0)
        _s["age55"] = _rng.random() < 0.5
    _v1 = ref.compute(_inp)["values"]
    _v2 = ref.compute(_swap(_inp))["values"]
    for _k, _x in _v1.items():
        _y = _v2[_k[:-2] + "_b"] if _k.endswith("_a") else _v2[_k[:-2] + "_a"] if _k.endswith("_b") else _v2[_k]
        if _x != _y:
            _swap_bad.append("#%d %s: %s vs %s" % (_n, _k, _x, _y))
check("12 HSA spouse swap with HSA: %d seeded households identical (first: %s)" % (N_HSA_SWAP, _swap_bad[:1]),
      len(_swap_bad), 0)

# ---------------- spec: New Jersey resident rules: no NJ tax when line 29 <= 20,000 (MFJ), research 13 ----------------
import copy  # noqa: E402
# Expected values come from the official Tax Table JSON (filing status 2), not from ref.nj_tax. Research 13: the
# MFJ rows are identical in 2025 and 2026, and the threshold is 20,000 in both years.
_NJT = {y: {r[0]: r[2] for r in json.load(open(os.path.join(_here, "nj_table_%d.json" % y)))["rows"]}
        for y in (2025, 2026)}
_A9_CTC = {2025: 1000, 2026: 1250}       # research 13 line 65, taxable income 30,000 or less


def _a9_table(y, x):
    return 0 if x <= 0 else _NJT[y][(int(x) // 50) * 50]


for y in (2025, 2026):
    for row, want in ((10000, 140), (8000, 112), (14000, 196), (17950, 252), (18000, 252)):
        check("NJ no-tax %d official MFJ table row %d = %d (research 13)" % (y, row, want), _NJT[y][row], want)


def _a9_expect(name, y, v, prop=0, has_ny=False, nj_withheld=None):
    """NJ no-tax threshold rules (spec: New Jersey resident rules) on one household's values."""
    l29, ex = v["nj_gross_income"], v["nj_exemptions"]
    l39 = max(0, l29 - ex)
    if l29 <= 20000:
        check(name + " line43 = 0 (item 1)", v["nj_tax_before_credits"], 0)
        check(name + " COJ credit = 0 (item 2)", v["nj_coj_credit"], 0)
        check(name + " property deduction 0 (item 4)", v["nj_property_deduction"], 0)
        check(name + " uses deduction false (item 4)", v["nj_uses_property_deduction"], False)
        check(name + " property credit 0 (item 4)", v["nj_property_credit"], 0)
        check(name + " line42 still reported (item 5)", v["nj_taxable_income"], l39)
        check(name + " NJ EITC = 40% fed EIC (item 3)", v["nj_eitc"], ref.rhu(D(v["fed_eitc"]) * D("0.4")))
        check(name + " NJ CTC unaffected (item 3)", v["nj_ctc"], _A9_CTC[y] * NJ_YOUNG[0])
        check(name + " total = -(refundable credits) (item 3)", v["nj_total_tax"],
              -(v["nj_eitc"] + v["nj_ctc"] + v["nj_care_credit"]))
    else:
        check(name + " above threshold: tax > 0", v["nj_tax_before_credits"] > 0, True)
        if prop:
            check(name + " above threshold: property benefit", v["nj_property_deduction"] + v["nj_property_credit"] > 0, True)
        if not has_ny and not prop:
            check(name + " above threshold: full Tax Table amount on line 42", v["nj_tax_before_credits"], _a9_table(y, l39))
        if not has_ny and prop:
            d = min(prop, 15000)
            use = _a9_table(y, l39) - _a9_table(y, max(0, l39 - d)) >= 50
            check(name + " above threshold: Worksheet I choice", v["nj_uses_property_deduction"], use)
            check(name + " above threshold: line 43", v["nj_tax_before_credits"], _a9_table(y, max(0, l39 - d) if use else l39))
            check(name + " above threshold: credit", v["nj_property_credit"], 0 if use else 50)
    if nj_withheld is not None:
        check(name + " nj_balance = total - withheld", v["nj_balance"], v["nj_total_tax"] - nj_withheld)


NJ_YOUNG = [0]
W = 300
# Research 13 test cases 1-9 (MFJ, NJ resident, each year)
for y in (2025, 2026):
    for case, l29, l42, old in ((1, 12000, 10000, 140), (2, 19999, 17999, 252), (3, 20000, 18000, 252), (4, 20001, 18001, 252)):
        NJ_YOUNG[0] = 0
        v = hh(y, ("NJ", l29), withheld=({"nj": W}, {}))
        check("NJ no-tax r13 #%d %d line29" % (case, y), v["nj_gross_income"], l29)
        check("NJ no-tax r13 #%d %d line42" % (case, y), v["nj_taxable_income"], l42)
        check("NJ no-tax r13 #%d %d old Tax Table amount %d" % (case, y, old), _a9_table(y, l42), old)
        check("NJ no-tax r13 #%d %d line43" % (case, y), v["nj_tax_before_credits"], 0 if l29 <= 20000 else old)
        if l29 <= 20000:   # refund = W plus refundable credits (NJEITC; no children)
            check("NJ no-tax r13 #%d %d refund = W + NJEITC" % (case, y), v["nj_balance"], -(W + v["nj_eitc"]))
        _a9_expect("NJ no-tax r13 #%d %d" % (case, y), y, v, nj_withheld=W)
    # 5: 19,000, two children age 5 or under; exemptions 5,000; line 42 14,000; refund W + 0.4E + 2 x CTC
    NJ_YOUNG[0] = 2
    v = hh(y, ("NJ", 19000), deps=(2, 5), withheld=({"nj": W}, {}))
    check("NJ no-tax r13 #5 %d exemptions" % y, v["nj_exemptions"], 5000)
    check("NJ no-tax r13 #5 %d line42" % y, v["nj_taxable_income"], 14000)
    check("NJ no-tax r13 #5 %d table would be 196" % y, _a9_table(y, 14000), 196)
    check("NJ no-tax r13 #5 %d line43" % y, v["nj_tax_before_credits"], 0)
    check("NJ no-tax r13 #5 %d fed EIC > 0" % y, v["fed_eitc"] > 0, True)
    check("NJ no-tax r13 #5 %d refund = W + 0.4E + 2 x CTC" % y, v["nj_balance"],
          -(W + ref.rhu(D(v["fed_eitc"]) * D("0.4")) + 2 * _A9_CTC[y]))
    _a9_expect("NJ no-tax r13 #5 %d" % y, y, v, nj_withheld=W)
    # 6: 20,001, same family: Tax Table amount for 15,001
    v = hh(y, ("NJ", 20001), deps=(2, 5), withheld=({"nj": W}, {}))
    check("NJ no-tax r13 #6 %d line42" % y, v["nj_taxable_income"], 15001)
    check("NJ no-tax r13 #6 %d line43 = table row 15,000-15,050" % y, v["nj_tax_before_credits"], _a9_table(y, 15001))
    # 7: 18,000 with the NY worker; NY tax > 0 needs the EIC gone (interest above every year's EIC investment
    # limit), so the NY spouse earns 5,500 and interest is 12,500 (research uses 10,000 NY wages; the rule is the same)
    NJ_YOUNG[0] = 0
    for nyw, intr in ((5500, 12500), (7500, 12500)):
        v = hh(y, ("NY", nyw), ("NJ", 0), interest=intr, withheld=({"nj": 200}, {"nj": 100}))
        nm = "NJ no-tax r13 #7 %d NY %d + interest %d" % (y, nyw, intr)
        check(nm + " line29", v["nj_gross_income"], nyw + intr)
        check(nm + " NY tax > 0", v["ny_tax"] > 0, True)
        check(nm + " line43 = 0", v["nj_tax_before_credits"], 0)
        check(nm + " line44 = 0", v["nj_coj_credit"], 0)
        check(nm + " refund = W", v["nj_balance"], -300)
        _a9_expect(nm, y, v, has_ny=True, nj_withheld=300)
    # 8: needs a spouse 65+ (senior Property Tax Credit); the contract has no age input and spec: Scope and what is not covered
    # assumes both spouses are 25 to 64, so only the under-65 counterpart (case 9) is representable.
    # 9: 12,000, both under 65, property tax paid: no deduction, no credit
    v = hh(y, ("NJ", 12000), propertyTax=3000, withheld=({"nj": W}, {}))
    check("NJ no-tax r13 #9 %d line41" % y, v["nj_property_deduction"], 0)
    check("NJ no-tax r13 #9 %d line56" % y, v["nj_property_credit"], 0)
    check("NJ no-tax r13 #9 %d line43" % y, v["nj_tax_before_credits"], 0)
    check("NJ no-tax r13 #9 %d refund = W + NJEITC (no 50)" % y, v["nj_balance"], -(W + v["nj_eitc"]))
    _a9_expect("NJ no-tax r13 #9 %d" % y, y, v, prop=3000, nj_withheld=W)


# Pins at line 29 = 19,999 / 20,000 / 20,001 per year: input mixes, children, NY spouse, property tax
def _a9_mixes(T):
    """(label, spouses, extra) with NJ line 29 = T exactly (NJ wages = salary - 401(k); health, HSA, DCFSA stay in)."""
    sp = lambda ws, sal, **k: dict({"workState": ws, "salary": sal, "withheld": {"fed": None, "ny": None, "nj": 150}}, **k)
    return [("wages only", [sp("NJ", T), sp("none", 0)], {}),
            ("wages + 401k", [sp("NJ", T + 2500, k401=2500), sp("none", 0)], {}),
            ("wages + health", [sp("NJ", T, healthPremiums=2400), sp("none", 0)], {}),
            ("two earners + interest", [sp("NJ", 9000), sp("NJ", T - 10234)], {"interest": 1234}),
            ("NY spouse", [sp("NJ", 8000), sp("NY", T - 8000)], {}),
            ("NY spouse + 401k + dividends", [sp("NY", T - 7000 + 1000, k401=1000), sp("NJ", 6000)],
             {"ordDividends": 1000, "qualDividends": 600})]


for y in (2025, 2026):
    for T in (19999, 20000, 20001):
        for lbl, sps, extra in _a9_mixes(T):
            for deps in ((), (1, 4), (3,), (7, 12)):
                for prop in (0, 4000):
                    inp = {"year": y, "spouses": copy.deepcopy(sps), "dependents": [{"age": a} for a in deps],
                           "propertyTax": prop}
                    inp.update(extra)
                    v = ref.compute(inp)["values"]
                    nm = "NJ no-tax pin %d line29 %d %s deps %s prop %d" % (y, T, lbl, deps, prop)
                    check(nm + " lands", v["nj_gross_income"], T)
                    NJ_YOUNG[0] = sum(1 for a in deps if a <= 5)
                    _a9_expect(nm, y, v, prop=prop, has_ny="NY" in lbl, nj_withheld=300)
    # item 5: federal state-tax deduction uses the corrected NJ tax (withholding blank -> assumed = max(0, NJ total))
    v = hh(y, ("NJ", 20000))
    contrib = v["nj_ui_a"] + v["nj_tdi_a"] + v["nj_fli_a"]
    check("NJ no-tax downstream %d at 20,000: SALT = payroll contributions only (no NJ tax)" % y,
          abs(v["fed_salt_deduction"] - contrib) <= 1, True)
    v = hh(y, ("NJ", 20001))
    contrib = v["nj_ui_a"] + v["nj_tdi_a"] + v["nj_fli_a"]
    check("NJ no-tax downstream %d at 20,001: SALT includes NJ tax" % y,
          abs(v["fed_salt_deduction"] - contrib - max(0, v["nj_total_tax"])) <= 1, True)

# ---------------- spec: Options: ny2026CharityUsesFederalFloor defaults to false (research 05, NY section) ----------------
def _a10(y, sal, don, opt, **kw):
    inp = {"year": y, "spouses": [{"workState": "NY", "salary": sal}, {"workState": "none"}], "donations": don}
    inp.update(kw)
    if opt is not None:
        inp["options"] = {"ny2026CharityUsesFederalFloor": opt}
    return ref.compute(inp)["values"]


for sal, don, prop, mort in ((150000, 10000, 12000, 15000), (180000, 25000, 9000, 20000), (60000, 6000, 8000, 9000)):
    vf, vt, vm = (_a10(2026, sal, don, o, propertyTax=prop, mortgageInterest=mort) for o in (False, True, None))
    nm = "NY gifts 2026 NY itemizer AGI %d gifts %d" % (sal, don)
    check(nm + " itemizes on NY both ways", vf["ny_itemizes"] and vt["ny_itemizes"], True)
    # NYAGI under 200,000 (no IT-196 line 46 reduction, no Pease): IT-196 line 19 differs by exactly 0.5% of federal AGI
    check(nm + " false - true = 0.5% x AGI", vf["ny_deduction"] - vt["ny_deduction"], int(ref.rhu(D(sal) * D("0.005"))))
    check(nm + " missing option == false", vm == vf, True)
    check(nm + " false lowers NY tax", vf["ny_tax"] <= vt["ny_tax"], True)
    # federal moves only through the state income tax deducted (assumed NY withholding = NY tax, which falls)
    check(nm + " federal SALT not higher when false", vf["fed_salt_deduction"] <= vt["fed_salt_deduction"], True)
    check(nm + " federal AGI unaffected", vf["fed_agi"], vt["fed_agi"])
# NYAGI over 1,000,000: IT-196 line 47 = 50% of line 19 (charity only); false: full gift, true: gift - 0.5% AGI
for sal, don in ((2000000, 100000), (1500000, 60000)):
    vf, vt = _a10(2026, sal, don, False), _a10(2026, sal, don, True)
    check("NY gifts 2026 NYAGI %d false: 50%% of full gift %d" % (sal, don), vf["ny_deduction"], don // 2)
    check("NY gifts 2026 NYAGI %d true: 50%% of gift - 0.5%% AGI" % sal, vt["ny_deduction"],
          int(ref.rhu((D(don) - D(sal) * D("0.005")) * D("0.5"))))
# gift below the floor: true gives NY no gift (std deduction wins); false keeps it
vf, vt = _a10(2026, 2000000, 9000, False), _a10(2026, 2000000, 9000, True)
check("NY gifts 2026 gift 9,000 below 10,000 floor: true -> NY standard", vt["ny_deduction"], 16050)
check("NY gifts 2026 gift 9,000 below floor: false -> NY std vs 4,500 still std", vf["ny_deduction"], 16050)
vf, vt = _a10(2026, 2000000, 40000, False), _a10(2026, 2000000, 40000, True)
check("NY gifts 2026 gift 40,000: false 20,000, true 15,000 < NY standard 16,050", (vf["ny_deduction"], vt["ny_deduction"]), (20000, 16050))
# 2025: the option has no effect
for y in (2025,):
    for sal, don, prop, mort in ((150000, 10000, 12000, 15000), (2000000, 100000, 0, 0), (90000, 0, 5000, 5000)):
        vf, vt, vm = (_a10(y, sal, don, o, propertyTax=prop, mortgageInterest=mort) for o in (False, True, None))
        check("NY gifts %d option false == true (AGI %d gifts %d)" % (y, sal, don), vf == vt, True)
        check("NY gifts %d option missing == true (AGI %d gifts %d)" % (y, sal, don), vm == vt, True)

# ---------------- health FSA through payroll (spec: Wage definitions, Validation and clamps) ----------------
# Limits verified against the IRS text: Rev. Proc. 2024-40 sec. 3.16 ($3,300),
# 2025-32 sec. 4.15 ($3,400), "the dollar limitation under section 125(i) on voluntary employee salary reductions
# for contributions to health flexible spending arrangements". Expected values are hand arithmetic, not ref output.
HFSA = {2025: 3300, 2026: 3400}
HFSA_BOTH = ("Health FSA and HSA both entered: a general-purpose health FSA normally blocks HSA contributions for "
             "both spouses; only a limited-purpose FSA allows both.")
HFSA_KEYS = ("health_fsa_a", "health_fsa_b", "health_fsa_total")


def hfsa_warn(tag, y):
    # spec: Validation and clamps check 6: the limit is per plan year, so an amount above it is used as entered
    return "%s health FSA above the %d plan-year limit of $%d; used as entered." % (tag, y, HFSA[y])


def rint(x):
    return int(ref.rhu(D(x)))


def hf(y, spouses, **kw):
    sps = []
    for t in spouses:
        x = {"workState": t[0], "salary": t[1]}
        if len(t) > 2 and t[2] is not None:
            x["healthFsa"] = t[2]
        if len(t) > 3:
            x.update(t[3])
        sps.append(x)
    inp = {"year": y, "spouses": sps}
    inp.update(kw)
    return inp


def ss(x):
    return int(ref.rhu(D(x) * D("0.062")))


def med(x):
    return int(ref.rhu(D(x) * D("0.0145")))


for y in (2025, 2026):
    L = HFSA[y]
    check("health FSA %d PARAMS health_fsa_limit" % y, ref.PARAMS[y]["health_fsa_limit"], L)
    # under / at / $1 above / 3,875.50 above / about twice the limit, NJ worker and NY worker (spouse A), B none.
    # spec: Validation and clamps check 6: above the limit the amount is used as entered (no legal clamp), with the plan-year warning.
    for ws in ("NJ", "NY"):
        for amt in (D(L - 1), D(L), D(L + 1), D("3875.50"), D(2 * L) + D("0.40")):
            above = amt > L
            want = amt
            r = run(hf(y, [(ws, 100000, amt), ("none", 0)]))
            v, nm = r["values"], "health FSA plan-year %d %s worker healthFsa %s" % (y, ws, amt)
            check(nm + " counted as entered", (v["health_fsa_a"], v["health_fsa_b"], v["health_fsa_total"]),
                  (rint(want), 0, rint(want)))
            check(nm + " warning iff above limit", hfsa_warn("Spouse A", y) in r["warnings"], above)
            check(nm + " no other health FSA warning", sum(1 for w in r["warnings"] if "health FSA" in w), 1 if above else 0)
            check(nm + " no old clamp wording", any("clamped to the limit" in w for w in r["warnings"]), False)
            check(nm + " box 1 = 100,000 - FSA", v["fed_wages_a"], rint(100000 - want))
            check(nm + " fed_wages", v["fed_wages"], rint(100000 - want))
            check(nm + " SS on salary - FSA", v["ss_a"], ss(100000 - want))
            check(nm + " Medicare on salary - FSA", v["medicare_a"], med(100000 - want))
            check(nm + " NJ wages not reduced (TB-39(R) ex. 2)", v["nj_wages_a"], 100000)
            check(nm + " NJ line 29", v["nj_gross_income"], 100000)
            v0 = run(hf(y, [(ws, 100000, 0), ("none", 0)]))["values"]
            for k in ("nj_ui_a", "nj_tdi_a", "nj_fli_a", "ny_sdi_a", "ny_pfl_a", "nj_exemptions"):
                check(nm + " %s unchanged (gross salary base)" % k, v[k], v0[k])
            check(nm + " take_home = gross - tax - FSA", v["take_home"], rint(100000 - v["total_tax"] - want))
            if ws == "NY":
                check(nm + " NY source wages follow box 1", (v["ny_source_wages_a"], v["ny_source_income"]),
                      (rint(100000 - want), rint(100000 - want)))
                check(nm + " NJ-COJ line 1 = min(NY column, NJ wages)", v["nj_income_taxed_by_ny"], rint(100000 - want))
            else:
                check(nm + " no NY amounts", (v["ny_tax"], v["ny_source_income"]), (0, 0))
    # far above the limit, both spouses: per-spouse limit (not a household limit), one warning per spouse,
    # amounts used as entered (plan-year limit): 9,999.99 + (L + 500)
    r = run(hf(y, [("NY", 120000, D("9999.99")), ("NJ", 80000, L + 500)]))
    v = r["values"]
    check("health FSA plan-year %d both spouses over: used as entered" % y, (v["health_fsa_a"], v["health_fsa_b"], v["health_fsa_total"]),
          (10000, L + 500, rint(D("9999.99") + L + 500)))
    check("health FSA plan-year %d both spouses over: warning A" % y, hfsa_warn("Spouse A", y) in r["warnings"], True)
    check("health FSA plan-year %d both spouses over: warning B" % y, hfsa_warn("Spouse B", y) in r["warnings"], True)
    check("health FSA plan-year %d both spouses over: fed_wages" % y, v["fed_wages"], rint(200000 - D("9999.99") - L - 500))
    check("health FSA plan-year %d both spouses over: NY source wages A" % y, v["ny_source_wages_a"], rint(120000 - D("9999.99")))
    check("health FSA %d both spouses over: NJ line 29 unchanged" % y, v["nj_gross_income"], 200000)
    # New Jersey and New York workers each at about twice the limit (2L + 0.40)
    _2l = D(2 * L) + D("0.40")
    r = run(hf(y, [("NY", 110000, _2l), ("NJ", 70000, _2l)]))
    v = r["values"]
    check("health FSA plan-year %d NY + NJ workers at 2x limit: counted" % y, (v["health_fsa_a"], v["health_fsa_b"], v["health_fsa_total"]),
          (2 * L, 2 * L, rint(2 * _2l)))
    check("health FSA plan-year %d NY + NJ workers at 2x limit: one warning each" % y,
          (r["warnings"].count(hfsa_warn("Spouse A", y)), r["warnings"].count(hfsa_warn("Spouse B", y))), (1, 1))
    check("health FSA plan-year %d NY + NJ workers at 2x limit: box 1 A/B" % y, (v["fed_wages_a"], v["fed_wages_b"]),
          (rint(110000 - _2l), rint(70000 - _2l)))
    check("health FSA plan-year %d NY + NJ workers at 2x limit: SS A/B" % y, (v["ss_a"], v["ss_b"]), (ss(110000 - _2l), ss(70000 - _2l)))
    check("health FSA plan-year %d NY + NJ workers at 2x limit: NJ wages not reduced" % y, (v["nj_wages_a"], v["nj_wages_b"]), (110000, 70000))
    check("health FSA plan-year %d NY + NJ workers at 2x limit: NY source wages A" % y, v["ny_source_wages_a"], rint(110000 - _2l))
    # both spouses at the limit together: kept (no household cap)
    r = run(hf(y, [("NJ", 90000, L), ("NJ", 60000, L)]))
    check("health FSA %d both at limit kept" % y, r["values"]["health_fsa_total"], 2 * L)
    check("health FSA %d both at limit: no warning" % y, any("health FSA above" in w for w in r["warnings"]), False)
    # with payroll HSA: numbers unchanged, exactly one "both entered" warning
    r = run(hf(y, [("NJ", 100000, 1000, {"hsa": 2000}), ("NY", 80000, 500)], hsaCoverage="family"))
    v = r["values"]
    check("health FSA %d with HSA: box 1 = 180,000 - 1,500 - 2,000" % y, v["fed_wages"], 176500)
    check("health FSA %d with HSA: SS A on 97,000" % y, v["ss_a"], ss(97000))
    check("health FSA %d with HSA: NJ wages keep both" % y, (v["nj_wages_a"], v["nj_wages_b"]), (100000, 80000))
    check("health FSA %d with HSA: keys" % y, (v["hsa_total"], v["health_fsa_total"]), (2000, 1500))
    check("health FSA %d with HSA: one both-entered warning" % y, r["warnings"].count(HFSA_BOTH), 1)
    r = run(hf(y, [("NJ", 100000, 1000, {"hsa": 2000}), ("NY", 80000, 500, {"hsa": 1000})]))
    check("health FSA %d both spouses HSA + FSA: still one warning" % y, r["warnings"].count(HFSA_BOTH), 1)
    check("health FSA %d FSA only: no both-entered warning" % y, HFSA_BOTH in run(hf(y, [("NJ", 100000, 1000), ("none", 0)]))["warnings"], False)
    check("health FSA %d HSA only: no both-entered warning" % y,
          HFSA_BOTH in run(hf(y, [("NJ", 100000, 0, {"hsa": 1000}), ("none", 0)]))["warnings"], False)
    # counted amounts decide: HSA on a non-working spouse is forced to 0, FSA on a non-working spouse clamps to 0
    r = run(hf(y, [("NJ", 100000, 1000), ("none", 0, None, {"hsa": 3000})]))
    check("health FSA %d FSA + HSA forced to 0: no both-entered warning" % y, HFSA_BOTH in r["warnings"], False)
    r = run(hf(y, [("NJ", 100000, 0, {"hsa": 3000}), ("none", 0, 1000)]))
    check("health FSA %d HSA + FSA clamped to 0 on non-working spouse: no both-entered warning" % y, HFSA_BOTH in r["warnings"], False)
    # salary clamp order: HSA, health premiums, health FSA, dependent care FSA, 401(k)
    # salary 10,000; HSA 2,000, health 6,000, FSA 3,000, DCFSA 3,000, 401(k) 2,000 -> excess 6,000: HSA 0, health 2,000
    r = run(hf(y, [("NJ", 10000, 3000, {"hsa": 2000, "healthPremiums": 6000, "k401": 2000}), ("none", 0)],
               dcfsa={"amount": 3000, "spouse": 0}, hsaCoverage="self"))
    v = r["values"]
    check("health FSA %d clamp: HSA cut first, FSA kept" % y, (v["hsa_a"], v["health_fsa_a"]), (0, 3000))
    check("health FSA %d clamp: SS wages 10,000 - 2,000 - 3,000 - 3,000" % y, v["ss_a"], ss(2000))
    check("health FSA %d clamp: NJ wages 10,000 - 2,000" % y, v["nj_wages_a"], 8000)
    check("health FSA %d clamp warning names health FSA after health premiums" % y,
          any("reduced (HSA, then health premiums, then health FSA, then dependent care FSA, then 401(k))" in w
              for w in r["warnings"]), True)
    # salary 5,000; health 1,000, FSA 3,000, DCFSA 2,000, 401(k) 1,000 -> excess 2,000: health 0, FSA 2,000
    r = run(hf(y, [("NY", 5000, 3000, {"healthPremiums": 1000, "k401": 1000}), ("NJ", 50000)],
               dcfsa={"amount": 2000, "spouse": 0}, dependents=[{"age": 4}], childcare=5000))
    v = r["values"]
    check("health FSA %d clamp: health then FSA (FSA 2,000)" % y, v["health_fsa_a"], 2000)
    check("health FSA %d clamp: SS wages 5,000 - 2,000 - 2,000" % y, v["ss_a"], ss(1000))
    # box 1 = 5,000 - 1,000 - 0 - 2,000 - 2,000 = 0, so the earned-income limit makes the 2,000 DCFSA line 26 (spec: Wage definitions)
    check("health FSA %d clamp: box 1 0 + line 26 2,000 (DCFSA and 401(k) kept)" % y, (v["fed_wages_a"], r["detail"]["line1e"]), (2000, 2000))
    check("health FSA %d clamp: take_home = gross - tax - all of salary A" % y, v["take_home"], 55000 - v["total_tax"] - 5000)
    # Plan-year limit: no legal clamp, the salary clamp still applies: FSA L + 1,000 on salary 3,000 -> 3,000;
    # plan-year warning still given
    r = run(hf(y, [("NJ", 3000, L + 1000), ("NJ", 60000)]))
    check("health FSA plan-year %d above limit, salary clamp -> 3,000" % y, r["values"]["health_fsa_a"], 3000)
    check("health FSA plan-year %d plan-year warning" % y, hfsa_warn("Spouse A", y) in r["warnings"], True)
    check("health FSA %d salary clamp warning" % y, any("exceed salary" in w for w in r["warnings"]), True)
    # above the limit, salary 2L - 500, health premiums 300, FSA 2L: excess 800 -> health 0, FSA cut 500 to 2L - 500
    r = run(hf(y, [("NY", 2 * L - 500, 2 * L, {"healthPremiums": 300}), ("NJ", 60000)]))
    check("health FSA plan-year %d above limit, partial salary clamp -> 2L - 500" % y, r["values"]["health_fsa_a"], 2 * L - 500)
    check("health FSA plan-year %d above limit, partial salary clamp: box 1 A 0" % y, r["values"]["fed_wages_a"], 0)
    # missing field == 0 (byte-identical), keys 0
    a = run(hf(y, [("NY", D("123456.78"), None, {"healthPremiums": 2000}), ("NJ", 54321)], dependents=[{"age": 4}],
               childcare=6000, interest=300))
    b = run(hf(y, [("NY", D("123456.78"), 0, {"healthPremiums": 2000}), ("NJ", 54321, 0)], dependents=[{"age": 4}],
               childcare=6000, interest=300))
    check("health FSA %d healthFsa missing == 0: values" % y, a["values"] == b["values"], True)
    check("health FSA %d healthFsa missing == 0: warnings" % y, a["warnings"] == b["warnings"], True)
    check("health FSA %d keys 0 when no health FSA" % y, tuple(a["values"][k] for k in HFSA_KEYS), (0, 0, 0))
    # negative -> 0 with the usual warning
    r = run(hf(y, [("NJ", 50000, -25), ("none", 0)]))
    check("health FSA %d negative healthFsa -> 0" % y, r["values"]["health_fsa_a"], 0)
    check("health FSA %d negative healthFsa warning" % y, "spouse A healthFsa was negative; set to 0" in r["warnings"], True)
    # non-working spouse: exactly as health premiums (salary 0 -> salary clamp cuts it to 0, with its warning)
    for amt in (1000, L + 1):
        rf = run(hf(y, [("NJ", 80000), ("none", 0, amt)]))
        rp = run(hf(y, [("NJ", 80000), ("none", 0, None, {"healthPremiums": amt})]))
        vf, vp = rf["values"], rp["values"]
        check("health FSA %d non-working spouse FSA %d counted 0" % (y, amt), vf["health_fsa_b"], 0)
        check("health FSA %d non-working spouse FSA %d: same values as health premiums %d" % (y, amt, amt),
              [k for k in vf if vf[k] != vp[k]], [])
        check("health FSA %d non-working spouse FSA %d: salary clamp warning" % (y, amt),
              "spouse B pre-tax amounts exceed salary; reduced (HSA, then health premiums, then health FSA, then "
              "dependent care FSA, then 401(k))" in rf["warnings"], True)
    # NJ $20,000 no-tax threshold: line 29 ignores the FSA
    for sal, taxed in ((20000, False), (20001, True)):
        v = run(hf(y, [("NJ", sal, 2000), ("none", 0)]))["values"]
        check("health FSA %d NJ line 29 %d with FSA 2,000" % (y, sal), v["nj_gross_income"], sal)
        check("health FSA %d NJ tax at line 29 %d with FSA" % (y, sal), v["nj_tax_before_credits"] > 0, taxed)
        check("health FSA %d box 1 %d - 2,000" % (y, sal), v["fed_wages"], sal - 2000)
    # high income: SS wage base and Additional Medicare move with the FSA
    v = run(hf(y, [("NY", 300000, L), ("none", 0)]))["values"]
    check("health FSA %d Additional Medicare withheld on 300,000 - FSA" % y, v["fed_addl_medicare_withheld"],
          int(ref.rhu((D(300000 - L) - 200000) * D("0.009"))))
    check("health FSA %d Medicare on 300,000 - FSA" % y, v["medicare_a"], med(300000 - L))

# cents: per-spouse keys round own raw, total rounds the raw sum; take_home rounds once
v = run(hf(2025, [("NJ", 50000, D("100.4")), ("NJ", 50000, D("100.4"))]))["values"]
check("health FSA health_fsa_a/b = 100 each, total round(200.80) = 201", tuple(v[k] for k in HFSA_KEYS), (100, 100, 201))
check("health FSA take_home subtracts the raw FSA (round once)", v["take_home"], int(ref.rhu(D(100000) - v["total_tax"] - D("200.8"))))
v = run(hf(2025, [("NJ", D("50000.5"), D("100.5")), ("NJ", 50000)]))["values"]
check("health FSA box 1 rounds raw (49,900.00)", v["fed_wages"], 99900)

# health FSA x and health premiums x are the same tax item: moving an amount between them changes only the
# health_fsa_* keys (and the order is adjacent in the salary clamp, so this holds even when it clamps)
_rng = random.Random(20261311)
_eq_bad = []
N_HFSA_EQ = 300
for _n in range(N_HFSA_EQ):
    _inp = _rand_household(_rng)
    _inp["year"] = _rng.choice([2025, 2026])
    if _rng.random() < 0.3:
        _inp["hsaCoverage"] = _rng.choice(["family", "self"])
        for _s in _inp["spouses"]:
            _s["hsa"] = _cents(_rng, 0, 9000)
    _moved = copy.deepcopy(_inp)
    for _s in _moved["spouses"]:
        _x = min(_s["healthPremiums"], _cents(_rng, 0, HFSA[_inp["year"]]))
        _s["healthPremiums"] -= _x
        _s["healthFsa"] = _x
    _v1, _v2 = ref.compute(_inp)["values"], ref.compute(_moved)["values"]
    _d = [k for k in _v1 if k not in HFSA_KEYS and _v1[k] != _v2[k]]
    if _d:
        _eq_bad.append("#%d %s" % (_n, _d))
check("health FSA health FSA taxed exactly like health premiums, %d seeded households (first: %s)"
      % (N_HFSA_EQ, _eq_bad[:1]), len(_eq_bad), 0)

# spec: Invariants: spouse swap symmetry with healthFsa (and HSA), own seed
_rng = random.Random(20261312)
_swap_bad = []
N_HFSA_SWAP = 300
for _n in range(N_HFSA_SWAP):
    _inp = _rand_household(_rng)
    _inp["year"] = _rng.choice([2025, 2026])
    for _s in _inp["spouses"]:
        _s["healthFsa"] = _cents(_rng, 0, 5000) if _rng.random() < 0.8 else D(0)
        if _rng.random() < 0.3:
            _s["hsa"] = _cents(_rng, 0, 9000)
            _s["age55"] = _rng.random() < 0.5
    _inp["hsaCoverage"] = _rng.choice(["family", "self"])
    _v1 = ref.compute(_inp)["values"]
    _v2 = ref.compute(_swap(_inp))["values"]
    for _k, _x in _v1.items():
        _y = _v2[_k[:-2] + "_b"] if _k.endswith("_a") else _v2[_k[:-2] + "_a"] if _k.endswith("_b") else _v2[_k]
        if _x != _y:
            _swap_bad.append("#%d %s: %s vs %s" % (_n, _k, _x, _y))
check("health FSA spouse swap with health FSA: %d seeded households identical (first: %s)" % (N_HFSA_SWAP, _swap_bad[:1]),
      len(_swap_bad), 0)

print("PASS %d  FAIL %d  XFAIL %d  XPASS %d" % (len(PASS), len(FAIL), len(XFAIL), len(XPASS)))
for f in FAIL:
    print("FAIL  " + f)
for f in XFAIL:
    print("XFAIL " + f)
for f in XPASS:
    print("XPASS " + f)
sys.exit(1 if FAIL or XPASS else 0)
