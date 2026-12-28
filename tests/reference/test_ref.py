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
# Corrected for spec 6 "AMT and the itemized limitation" (research 25): Schedule A before the limitation
# D = 10,000 + 50,000 = 60,000; R = 5.4% x min(60,000, 900,000 - 768,700) = 3,240; line 18 = 56,760.
# Old AMTI 900,000 - 56,760 + 10,000 = 853,240; new AMTI = 853,240 - R = 850,000 = 900,000 - (60,000 - 10,000).
check("09 6251 2026 itemizer AMTI = AGI - pre-68 total + line 7 (line 3 = -R)",
      v["detail"]["amti"], 900000 - 60000 + 10000)
check("09 6251 2026 itemizer line 3 = -R (-3,240)", v["detail"]["f6251_line3"], -3240)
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
# 2025, 2026 and 2027 are supported (spec 18.10.11: 2027 because PARAMS[2027] exists); 2024 and 2028 are rejected
# exactly like 2023 (same exception, same message).
_year_errors = {}
for _y in (2023, 2024, 2028):
    try:
        ref.compute({"year": _y})
        _year_errors[_y] = None
    except ValueError as e:
        _year_errors[_y] = str(e)
check("year 2023 rejected (ValueError)", _year_errors[2023] is not None, True)
check("year 2023 message (spec 18.10.11)", _year_errors[2023] == "year must be 2025, 2026 or 2027", True)
check("year 2024 rejected exactly like 2023 (%s)" % _year_errors[2024], _year_errors[2024] == _year_errors[2023], True)
check("year 2028 rejected exactly like 2023", _year_errors[2028] == _year_errors[2023], True)
check("year 2027 accepted (spec 18.10.11)", ref.compute({"year": 2027})["filingStatus"] == "joint", True)
check("PARAMS holds 2025, 2026 and 2027", sorted(ref.PARAMS) == [2025, 2026, 2027], True)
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
    check("health FSA %d healthFsa missing == 0: warnings" % y, sorted(a["warnings"]) == sorted(b["warnings"]), True)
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

# =====================================================================================================
# Filing statuses (docs/spec.md). Expected values are worked by hand from the forms
# quoted in research 14 (federal), 15 (New Jersey), 16 (New York), 17 (separate split) and 22 (worked returns).
# =====================================================================================================
def _norm(x):
    if isinstance(x, bool) or x is None:
        return ("b", x)
    if isinstance(x, str):
        return ("s", x)
    if isinstance(x, dict):
        return ("d", tuple(sorted((k, _norm(v)) for k, v in x.items())))
    if isinstance(x, (list, tuple)):
        return ("l", tuple(_norm(v) for v in x))
    return ("n", D(str(x)).normalize())


def checkeq(name, got, want):
    """check() for structures: numbers compare as decimals, booleans, None and strings exactly."""
    if _norm(got) == _norm(want):
        PASS.append(name)
    else:
        FAIL.append("%s: got %s, want %s" % (name, got, want))


def fs(year, status, spouses, deps=(), **kw):
    """Full result for a household with a filing status. spouses: list of (workState, salary[, extra dict])."""
    sp = []
    for s in spouses:
        d = {"workState": s[0], "salary": s[1]}
        if len(s) > 2:
            d.update(s[2])
        sp.append(d)
    inp = {"year": year, "spouses": sp, "dependents": [x if isinstance(x, dict) else {"age": x} for x in deps]}
    if status is not None:
        inp["filingStatus"] = status
    inp.update(kw)
    return ref.compute(inp)


def rv(res, r):
    return res["returns"][r]["values"]


Y2 = (2025, 2026)

# ---------------- research 22: three hand-worked 2025 returns ----------------
_h1 = fs(2025, "single", [("NY", 95000, {"k401": 9000, "healthPremiums": 2400})], interest=1250.40, ordDividends=3000,
         qualDividends=2000, stGains=500, ltGains=4000, propertyTax=8500, mortgageInterest=9800, donations=2500)
for k, want in (("fed_agi", 92350), ("fed_itemized_total", 24989), ("fed_taxable_income", 67361), ("fed_regular_tax", 9317),
                ("fed_amt", 0), ("fed_total_tax", 9317), ("ny_deduction", 20800), ("ny_taxable_income", 71550),
                ("ny_tax_before_credits", 3771), ("ny_income_pct", 0.9053), ("ny_tax", 3414), ("nj_gross_income", 94750),
                ("nj_exemptions", 1000), ("nj_property_deduction", 8500), ("nj_taxable_income", 85250),
                ("nj_tax_before_credits", 3306), ("nj_coj_credit", 2917), ("nj_property_credit", 0), ("nj_total_tax", 389),
                ("payroll_total", 7470), ("total_tax", 20590)):
    checkeq("22 household 1 (single 2025) " + k, _h1["values"][k], want)
checkeq("22 household 1 no warnings", _h1["warnings"], [])

_h2 = fs(2025, "hoh", [("NY", 88000, {"k401": 8000, "healthPremiums": 3600})], deps=(4, 10), interest=640,
         ordDividends=1800, qualDividends=1200, ltGains=2500, propertyTax=9600, mortgageInterest=11000, donations=1500)
for k, want in (("fed_agi", 81340), ("fed_itemized_total", 25317), ("fed_itemizes", True), ("fed_taxable_income", 56023),
                ("fed_regular_tax", 5939), ("fed_ctc_nonrefundable", 4400), ("fed_actc", 0), ("fed_eitc", 0),
                ("fed_total_tax", 1539), ("ny_deduction", 22100), ("ny_exemptions", 2000), ("ny_taxable_income", 57240),
                ("ny_tax_before_credits", 2899), ("ny_tax", 2723), ("nj_gross_income", 84940), ("nj_exemptions", 4000),
                ("nj_uses_property_deduction", False), ("nj_taxable_income", 80940), ("nj_tax_before_credits", 1696),
                ("nj_coj_credit", 1525), ("nj_property_credit", 50), ("nj_ctc", 0), ("nj_total_tax", 121),
                ("payroll_total", 6829), ("total_tax", 11212)):
    checkeq("22 household 2 (head of household 2025) " + k, _h2["values"][k], want)

_h3 = fs(2025, "separate", [("NY", 145000, {"k401": 20000, "healthPremiums": 4800}), ("NJ", 62000, {"k401": 4000})],
         deps=({"age": 6, "claimedBy": 0},), childcare=9000, dcfsa={"amount": 5000, "spouse": 0}, interest=2400,
         ordDividends=5000, qualDividends=4000, stGains=1000, ltGains=8000, propertyTax=14000, mortgageInterest=20000,
         donations=6000)
for r, rows in ((0, (("fed_wages", 117700), ("fed_agi", 125900), ("fed_salt_deduction", 6748 + 7000),
                     ("fed_itemized_total", 26748), ("fed_itemizes", True), ("fed_std_deduction", 0),
                     ("fed_taxable_income", 99152), ("fed_regular_tax", 16313), ("fed_amt", 0), ("fed_care_credit", 0),
                     ("fed_ctc_nonrefundable", 2200), ("fed_niit", 34), ("fed_addl_medicare", 92),
                     ("fed_addl_medicare_withheld", 0), ("fed_eitc", 0), ("fed_total_tax", 14239),
                     ("ny_deduction", 17410), ("ny_itemizes", True), ("ny_taxable_income", 107490),
                     ("ny_tax_before_credits", 6089), ("ny_income_pct", 0.9349), ("ny_tax", 5693),
                     ("nj_gross_income", 133200), ("nj_exemptions", 2500), ("nj_property_deduction", 7000),
                     ("nj_taxable_income", 123700), ("nj_tax_before_credits", 5753), ("nj_coj_credit", 5084),
                     ("nj_ctc", 0), ("nj_care_credit", 0), ("nj_total_tax", 669), ("payroll_total", 10728),
                     ("total_tax", 31329), ("fed_wages_b", 0), ("nj_wages_b", 0))),
                (1, (("fed_agi", 66200), ("fed_itemized_total", 22255), ("fed_taxable_income", 43945),
                     ("fed_regular_tax", 4313), ("fed_total_tax", 4313), ("ny_tax", 0), ("ny_taxable_income", 0),
                     ("nj_gross_income", 66200), ("nj_exemptions", 1000), ("nj_property_deduction", 7000),
                     ("nj_taxable_income", 58200), ("nj_tax_before_credits", 1724), ("nj_total_tax", 1724),
                     ("payroll_total", 5275), ("total_tax", 11312), ("fed_wages_a", 0), ("fed_wages_b", 58000)))):
    for k, want in rows:
        checkeq("22 household 3 (separate 2025) return %s %s" % ("AB"[r], k), rv(_h3, r)[k], want)
checkeq("22 household 3 household total_tax", _h3["values"]["total_tax"], 42641)
checkeq("22 household 3 pair choice", _h3["detail"]["pairChoice"], {"federal": "itemize", "ny": None})
checkeq("22 household 3 warnings", sorted(_h3["warnings"]), sorted([
    "Spouse 1 owes Additional Medicare Tax that the employer did not withhold (separate-return threshold $125,000).",
    "Dependent care FSA above $2,500 is taxable when filing separately; the excess is added to Spouse 1's wages.",
    "Filing separately while living together: no earned income credit, no child and dependent care credit, and no "
    "New Jersey child tax credit."]))
checkeq("22 household 3 ny_income_pct household is null", _h3["values"]["ny_income_pct"], None)
checkeq("22 household 3 Form 2441 line 19 = Spouse 2 box 1, line 26",
      (_h3["detail"]["returns"][0]["form2441_part3"][19], _h3["detail"]["returns"][0]["form2441_part3"][26]),
      (58000, 2500))
checkeq("22 household 3 return B has no Form 2441", _h3["detail"]["returns"][1]["form2441_part3"], None)

# ---------------- research 14 worked examples 1 to 13 ----------------
_q = ref.qdcgt(2025, D(60000), D(20000), D(0), "single")
checkeq("14 ex1 2025 single QDCG L9, L18, L22, L24, L25", (_q[9], _q[18], _q[22], _q[24], _q[25]),
      (8350, D("1747.50"), 4565, 8120, 6313))
checkeq("14 ex2 2025 hoh Tax Table 50,020", ref.fed_tax(2025, 50020, status="hoh"), 5663)
checkeq("14 ex3 2025 separate SALT MAGI 300,000 paid 30,000", ref.salt_limit(2025, D(30000), D(300000), "separate"), 12500)
checkeq("14 ex4 2026 separate SALT MAGI 300,000 paid 30,000", ref.salt_limit(2026, D(30000), D(300000), "separate"), 13075)
checkeq("14 ex5 2025 separate SALT MAGI 400,000 floor", ref.salt_limit(2025, D(30000), D(400000), "separate"), 5000)
checkeq("14 ex6 2025 single SALT MAGI 550,000 paid 45,000", ref.salt_limit(2025, D(45000), D(550000), "single"), 25000)
checkeq("14 ex7 2026 separate IRC 68 AGI 500,000 itemized 40,000",
      ref.schedule_a(2026, D(500000), D(20000), D(20000), D(0), "separate")["total"], 37840)
_a = ref.form6251(2026, D(700000), D(0), D(0), False, None, D(0), "separate")
checkeq("14 ex8 2026 separate AMT add-back: line 4, exemption, line 7", (_a["amti"], _a["exemption"], _a["l7"]),
      (729900, 0, 201927))
_a = ref.form6251(2026, D(600000), D(0), D(0), False, None, D(0), "single")
checkeq("14 ex9 2026 single AMT: exemption, line 7", (_a["exemption"], _a["l7"]), (40100, 151882))
for st, owed in (("separate", 765), ("single", 90)):
    _r = fs(2025, st, [("NJ", 210000)])
    v = rv(_r, 0) if st == "separate" else _r["values"]
    checkeq("14 ex10 2025 %s Medicare wages 210,000: Form 8959 line 7, withheld" % st,
          (v["fed_addl_medicare"], v["fed_addl_medicare_withheld"]), (owed, 90))
_r = fs(2025, "single", [("NJ", 230000)], deps=(5, 8))
checkeq("14 ex11 2025 single AGI 230,000 two children: credit 2,900", _r["values"]["fed_ctc_nonrefundable"], 2900)
_r = fs(2025, "joint", [("NJ", 230000)], deps=(5, 8))
checkeq("14 ex11 joint same AGI: no reduction", _r["values"]["fed_ctc_nonrefundable"], 4400)
checkeq("14 ex12 2026 hoh AGI 90,000 rate 27%", ref.care_rate(2026, D(90000), "hoh"), D("0.27"))
checkeq("14 ex12 2026 joint AGI 90,000 rate 35%", ref.care_rate(2026, D(90000), "joint"), D("0.35"))
checkeq("14 ex12 2025 hoh and joint 20%", (ref.care_rate(2025, D(90000), "hoh"), ref.care_rate(2025, D(90000))),
      (D("0.20"), D("0.20")))
checkeq("14 ex12 2026 hoh credit 1,620",
      ref.form2441_credit(2026, D(90000), 2, D(6000), D(90000), D(90000), D(0), status="hoh")[0], 1620)
checkeq("14 ex13 2025 hoh one child EIC 30,020", ref.eic_amount(2025, 1, D(30020), D(30020), D(0), "hoh"), 3261)
# 2026 non-joint care rate across the 75,000 step (14 S13: 50 - 15 - ceil((AGI - 75,000) / 2,000), floor 20)
for agi, pct in ((75000, "0.35"), (75001, "0.34"), (77000, "0.34"), (77001, "0.33"), (103000, "0.21"),
                 (103001, "0.20"), (250000, "0.20"), (15000, "0.50"), (15001, "0.49")):
    checkeq("2026 single care rate at AGI %d" % agi, ref.care_rate(2026, D(agi), "single"), D(pct))

# ---------------- federal Tax Table / worksheet boundary and rate identities ----------------
# below 100,000: status schedule at the row midpoint; at 100,000: Tax Computation Worksheet section
for y, st, ti, want in (
        (2025, "single", 99999, 16909),      # midpoint 99,975: 1,192.50 + 4,386 + 22% x 51,500 = 16,908.50
        (2025, "single", 100000, 16914),     # 22% x 100,000 - 5,086
        (2025, "hoh", 99999, 15170),         # 1,700 + 5,742 + 22% x 35,125 = 15,169.50
        (2025, "hoh", 100000, 15175),        # 22,000 - 6,825
        (2025, "separate", 100000, 16914),
        (2025, "separate", 400000, 110031),  # 37% x 400,000 - 37,968.75
        (2025, "single", 400000, 109547),    # 35% x 400,000 - 30,452.75
        (2026, "single", 100000, 16712),     # 22,000 - 5,288
        (2026, "hoh", 100000, 14901),        # 22,000 - 7,099
        (2026, "separate", 400000, 109082),  # 37% x 400,000 - 38,917.75 = 109,082.25
        (2026, "single", 400000, 108769)):   # 35% x 400,000 - 31,230.75 = 108,769.25
    checkeq("federal tax %d %s TI %d" % (y, st, ti), ref.fed_tax(y, ti, status=st), want)
_bad = []
for y, top in ((2025, 375800), (2026, 384350)):
    for ti in list(range(0, 100000, 997)) + list(range(100000, top, 7919)) + [top - 1, top]:
        if ref.fed_tax(y, ti, status="single") != ref.fed_tax(y, ti, status="separate"):
            _bad.append((y, ti))
checkeq("invariant 7: federal tax single = separate below the separate 37% start", _bad, [])
_bad = []
for y, top in ((2025, 300000), (2026, 306850)):
    for ti in range(1000, top + 1, 9973):
        for qd in (0, 5000, 50000):
            a = ref.qdcgt(y, D(ti), D(min(qd, ti)), D(0), "single")[25]
            b = ref.qdcgt(y, D(ti), D(min(qd, ti)), D(0), "separate")[25]
            if a != b:
                _bad.append((y, ti, qd))
checkeq("invariant 7: QDCG line 25 single = separate up to the separate line 13 amount", _bad, [])
# above line 13 they differ (draft Review log item 1): separate taxes part of the gain at 20%
_qs = ref.qdcgt(2025, D(310000), D(100000), D(0), "separate")
_q1 = ref.qdcgt(2025, D(310000), D(100000), D(0), "single")
checkeq("QDCG 2025 TI 310,000 gains 100,000: separate L17 90,000, L21 2,000; single L17 100,000",
      (_qs[17], _qs[21], _q1[17], _q1[21]), (90000, D(2000), 100000, D(0)))
checkeq("QDCG 2025 hoh line 6 64,750: 20,000 at 0%", ref.qdcgt(2025, D(60000), D(20000), D(0), "hoh")[9], 20000)
checkeq("QDCG 2026 single line 6 49,450", ref.qdcgt(2026, D(60000), D(20000), D(0), "single")[9], 9450)
checkeq("QDCG 2026 hoh line 13 579,600", ref.qdcgt(2026, D(600000), D(100000), D(0), "hoh")[16], 79600)

# ---------------- separate SALT worksheet across the phase-down (14 S9/S10, spec section 6) ----------------
for y, d5, magi, want in (
        (2025, 4000, 900000, 4000),      # 5d at most 5,000: 5d as is
        (2025, 5000, 900000, 5000),
        (2025, 6000, 100000, 6000),      # L9 40,000 / 2 = 20,000 > 5d
        (2025, 30000, 250000, 20000),    # at the threshold: no reduction
        (2025, 30000, 260000, 18500),    # (40,000 - 3,000) / 2
        (2025, 30000, 350000, 5000),     # (40,000 - 30,000) / 2
        (2025, 30000, 500000, 5000),     # floor 10,000 / 2
        (2026, 30000, 252500, 20200),
        (2026, 30000, 260001, 19075),    # (40,400 - 30% x 7,501) / 2 = 19,074.85
        (2026, 30000, 360000, 5000)):
    checkeq("separate SALT %d 5d %d MAGI %d" % (y, d5, magi), ref.salt_limit(y, D(d5), D(magi), "separate"), want)
for y, magi, want in ((2025, 500000, 40000), (2025, 600000, 10000), (2026, 505000, 40400)):
    checkeq("single and hoh SALT %d MAGI %d" % (y, magi),
          (ref.salt_limit(y, D(50000), D(magi), "single"), ref.salt_limit(y, D(50000), D(magi), "hoh")), (want, want))

# ---------------- AMT per status (14 S14/S15, Table 9) ----------------
for y, st, amti, ex, l7 in (
        (2025, "hoh", 300000, 88100, 55094),        # 26% x 211,900
        (2025, "single", 300000, 88100, 55094),
        (2025, "separate", 300000, 68500, 62429),   # 28% x 231,500 - 2,391
        (2026, "separate", 300000, 70100, 61927),   # 28% x 229,900 - 2,445 = 64,372 - 2,445
        (2026, "hoh", 300000, 90100, 54574)):       # 26% x 209,900
    a = ref.form6251(y, D(amti), D(0), D(0), False, None, D(0), st)
    checkeq("AMT %d %s AMTI %d: exemption, line 7" % (y, st, amti), (a["exemption"], a["l7"]), (ex, l7))
# 2025 separate add-back: 1,000,000 > 900,350: + min(25% x 99,650, 68,500) = 24,912.50, line 4 1,024,913
a = ref.form6251(2025, D(1000000), D(0), D(0), False, None, D(0), "separate")
checkeq("AMT 2025 separate add-back line 4, exemption, line 7", (a["amti"], a["exemption"], a["l7"]),
      (1024913, 0, 284585))
a = ref.form6251(2025, D(900350), D(0), D(0), False, None, D(0), "separate")
checkeq("AMT 2025 separate at the zero point: no add-back", a["amti"], 900350)
a = ref.form6251(2025, D(1000000), D(0), D(0), False, None, D(0), "single")
checkeq("AMT 2025 single: no add-back", a["amti"], 1000000)

# ---------------- EIC (14 Table 8, S4 Table) ----------------
# 2025 no child single: max 649, phase-out from 10,620 at 7.65%; earned 15,000 row midpoint 15,025
checkeq("EIC 2025 single no child 15,000", ref.eic_amount(2025, 0, D(15000), D(15000), D(0), "single"),
      int(ref.rhu(D(649) - D("0.0765") * (15025 - 10620))))
checkeq("EIC 2025 joint no child 15,000 (joint start 17,730 shows more)",
      ref.eic_amount(2025, 0, D(15000), D(15000), D(0)) > ref.eic_amount(2025, 0, D(15000), D(15000), D(0), "single"), True)
checkeq("EIC 2025 single no child at the 19,104 end", ref.eic_amount(2025, 0, D(19104), D(19104), D(0), "single"), 0)
checkeq("EIC 2026 hoh two children at the 58,629 end", ref.eic_amount(2026, 2, D(58629), D(58629), D(0), "hoh"), 0)
checkeq("EIC 2026 hoh two children 58,600 (positive)",
      ref.eic_amount(2026, 2, D(58600), D(58600), D(0), "hoh") > 0, True)
checkeq("EIC separate barred", ref.eic_amount(2025, 1, D(20000), D(20000), D(0), "separate"), 0)
for y in Y2:
    _r = fs(y, "separate", [("NJ", 15000), ("none", 0)], deps=({"age": 3, "claimedBy": 0},))
    checkeq("%d separate: federal and NJ EIC 0 (15 case 14)" % y, (rv(_r, 0)["fed_eitc"], rv(_r, 0)["nj_eitc"]), (0, 0))
    _r = fs(y, "single", [("NJ", 15000)], deps=(3,))
    checkeq("%d single one child: NJ EIC = 40%% of federal" % y, _r["values"]["nj_eitc"],
          int(ref.rhu(D(_r["values"]["fed_eitc"]) * D("0.40"))))

# ---------------- NIIT and Additional Medicare thresholds (14 Table 10) ----------------
for y in Y2:
    _r = fs(y, "single", [("NJ", 150000)], interest=80000)
    checkeq("%d single NIIT: 3.8%% x (230,000 - 200,000)" % y, _r["values"]["fed_niit"], 1140)
    _r = fs(y, "hoh", [("NJ", 150000)], deps=(5,), interest=80000)
    checkeq("%d hoh NIIT threshold 200,000" % y, _r["values"]["fed_niit"], 1140)
    _r = fs(y, "separate", [("NJ", 150000), ("none", 0)], interest=80000, allocation={"investmentShareA": 1})
    checkeq("%d separate NIIT threshold 125,000: 3.8%% x 80,000" % y, rv(_r, 0)["fed_niit"], 3040)
    _r = fs(y, "separate", [("NJ", 130000), ("NJ", 130000)])
    checkeq("%d separate Additional Medicare per return 0.9%% x 5,000" % y,
          (rv(_r, 0)["fed_addl_medicare"], rv(_r, 1)["fed_addl_medicare"], _r["values"]["fed_addl_medicare"]),
          (45, 45, 90))
    _r = fs(y, "single", [("NJ", 205000)])
    checkeq("%d single Additional Medicare = withheld 45" % y,
          (_r["values"]["fed_addl_medicare"], _r["values"]["fed_addl_medicare_withheld"]), (45, 45))

# ---------------- standard deductions and the separate pair rule ----------------
for y, std in ((2025, (15750, 23625, 15750)), (2026, (16100, 24150, 16100))):
    for st, want in zip(("single", "hoh", "separate"), std):
        _r = fs(y, st, [("NJ", 60000), ("NJ", 60000)])
        v = rv(_r, 0) if st == "separate" else _r["values"]
        checkeq("%d %s federal standard deduction" % (y, st), v["fed_std_deduction"], want)
# both itemize: return B with little itemized still itemizes (standard 0), never mixes
_r = fs(2025, "separate", [("NJ", 200000), ("NJ", 30000)], propertyTax=12000, mortgageInterest=30000,
        allocation={"propertyTaxShareA": 1, "mortgageShareA": 1})
checkeq("separate pair: same fed_itemizes on both returns", (rv(_r, 0)["fed_itemizes"], rv(_r, 1)["fed_itemizes"]),
      (True, True))
checkeq("separate pair: return B itemizes with standard deduction 0", rv(_r, 1)["fed_std_deduction"], 0)
_r = fs(2026, "separate", [("NJ", 60000), ("NJ", 60000)], donations=1500)
checkeq("2026 separate both standard: line 12f 750 each (cap 1,000)",
      (rv(_r, 0)["fed_charity_deduction"], rv(_r, 1)["fed_charity_deduction"]), (750, 750))
_r = fs(2026, "single", [("NJ", 60000)], donations=1500)
checkeq("2026 single non-itemizer gifts capped at 1,000", _r["values"]["fed_charity_deduction"], 1000)

# ---------------- New York (research 16 worked numbers, both years) ----------------
for st, nyagi, ti, w25, w26 in (
        ("single", 30000, 30000, 1487, 1457), ("separate", 30000, 30000, 1487, 1457), ("hoh", 60000, 60000, 3053, 2992),
        ("single", 100000, 92000, 4952, 4861), ("hoh", 90000, 78800, 4086, 4006),
        ("single", 130000, 122000, 7006, 6884), ("separate", 130000, 122000, 7006, 6884),
        ("single", 170000, 162000, 9720, 9558), ("single", 250000, 242000, 16013, 15947),
        ("hoh", 120000, 108800, 5935, 5826), ("hoh", 200000, 188800, 11328, 11139),
        ("hoh", 300000, 288800, 18899, 18795)):
    for y, want in ((2025, w25), (2026, w26)):
        checkeq("16 worked: %d %s NYAGI %d TI %d" % (y, st, nyagi, ti), ref.ny_line38(y, D(nyagi), D(ti), st), want)
_bad = []
for y in Y2:
    for nyagi in (20000, 107650, 120000, 160000, 300000, 1200000, 6000000):
        for ti in (100, 13000, 64999, 65000, 80650, 200000, 215400, 1000000, 5500000):
            if ti <= nyagi and ref.ny_line38(y, D(nyagi), D(ti), "single") != ref.ny_line38(y, D(nyagi), D(ti), "separate"):
                _bad.append((y, nyagi, ti))
checkeq("invariant 7: New York tax single = separate", _bad, [])
checkeq("16 household credit table 3: combined AGI 21,000, size 3", ref.ny_household_credit(D(21000), 3, "separate", 2025), 40)
checkeq("16 household credit table 1: AGI 6,500 single", ref.ny_household_credit(D(6500), 1, "single", 2025), 50)
checkeq("16 household credit table 1: AGI 28,000 single", ref.ny_household_credit(D(28000), 1, "single", 2026), 20)
checkeq("16 household credit table 1: AGI 28,001 single", ref.ny_household_credit(D(28001), 1, "single", 2025), 0)
checkeq("16 household credit table 3: AGI 32,001", ref.ny_household_credit(D(32001), 2, "separate", 2025), 0)
checkeq("16 household credit hoh uses table 2",
      ref.ny_household_credit(D(15000), 3, "hoh", 2025), ref.ny_household_credit(D(15000), 3, "joint", 2025))
for y in Y2:
    # single NY 20,000: TI 12,000 Tax Table midpoint 12,025; table 1 credit 45
    _r = fs(y, "single", [("NY", 20000)])
    l38 = int(ref.rhu(D(484 if y == 2025 else 473) + D("0.0525" if y == 2025 else "0.0515") * (12025 - 11700)))
    checkeq("%d single NY 20,000: deduction 8,000, line 38, household credit 45" % y,
          (_r["values"]["ny_deduction"], _r["values"]["ny_tax_before_credits"], _r["values"]["ny_credits"]),
          (8000, l38, 45))
    _r = fs(y, "hoh", [("NY", 40000)], deps=(5,))
    checkeq("%d hoh NY standard deduction 11,200" % y, _r["values"]["ny_deduction"], 11200)
    # separate, A NY 19,000 claims the child, B NJ 1,000: table 3 on 20,000 combined, size 3 = 45
    _r = fs(y, "separate", [("NY", 19000), ("NJ", 1000)], deps=({"age": 5, "claimedBy": 0},))
    l38 = int(ref.rhu(D(340 if y == 2025 else 332) + D("0.045" if y == 2025 else "0.044") * (10025 - 8500)))
    checkeq("%d separate household credit table 3 on combined AGI: line 38, credits, ny_tax" % y,
          (rv(_r, 0)["ny_tax_before_credits"], rv(_r, 0)["ny_credits"], rv(_r, 0)["ny_tax"]), (l38, 45, l38 - 45))
# IT-196 status amounts (16 S4 p.18 line 40 thresholds, p.20 worksheet 3 line 2)
for st, want in (("single", 19721 - 4930), ("hoh", 20000 - 5000), ("separate", 15632 - 3908)):
    checkeq("16 IT-196 2025 %s FAGI 350,000" % st,
          ref.it196(2025, D(350000), D(350000), D(0), D(10000), D(10000), D(0), st)["line49"], want)
for st, want in (("single", 18000), ("separate", 18000), ("hoh", 20000), ("joint", 20000)):
    checkeq("16 IT-196 2025 %s NYAGI 120,000 worksheet 3" % st,
          ref.it196(2025, D(120000), D(120000), D(0), D(10000), D(10000), D(0), st)["line49"], want)
# one-person IT-216 (2025): line 7 = own earned income; separate: none
_r = fs(2025, "single", [("NY", 30000)], deps=(5,), childcare=3000)
checkeq("16 IT-216 2025 single: line 8 = min(3,000, own, own)", _r["detail"]["it216"]["l8"], 3000)
_r = fs(2025, "separate", [("NY", 30000), ("NY", 30000)], deps=({"age": 5, "claimedBy": 0},), childcare=3000,
        allocation={"childcareSpouse": 0})
checkeq("16 IT-216 separate: not allowed", (_r["detail"]["returns"][0]["it216"], rv(_r, 0)["fed_care_credit"]), (None, 0))
_r = fs(2026, "single", [("NY", 30000)], deps=(5,), childcare=3000)
checkeq("16 IT-216 2026 nonresident: none", _r["detail"]["it216"], None)
# both spouses New York: pair rule; one New York return: free choice
for y in Y2:
    _r = fs(y, "separate", [("NY", 150000), ("NY", 40000)], propertyTax=20000, mortgageInterest=20000)
    checkeq("%d separate both NY: same ny_itemizes" % y, rv(_r, 0)["ny_itemizes"] == rv(_r, 1)["ny_itemizes"], True)
    checkeq("%d separate both NY: NY pair choice recorded" % y, _r["detail"]["pairChoice"]["ny"] in ("standard", "itemize"), True)
    _r = fs(y, "separate", [("NY", 150000), ("NJ", 40000)])
    checkeq("%d separate one NY return: no NY pair choice, return B ny 0" % y,
          (_r["detail"]["pairChoice"]["ny"], rv(_r, 1)["ny_tax"], rv(_r, 1)["ny_federal_agi"]), (None, 0, 0))

# ---------------- New Jersey (research 15 test cases) ----------------
for y in Y2:
    checkeq("15 case 1 %d single line 42 45,000" % y, ref.nj_tax(D(45000), "single", y), 995)
    checkeq("15 case 2 %d hoh line 42 45,000" % y, ref.nj_tax(D(45000), "hoh", y), 718)
    checkeq("15 case 4 %d separate line 42 9,001" % y, ref.nj_tax(D(9001), "separate", y), 126)
    checkeq("15 case 5 %d single line 42 17,000" % y, ref.nj_tax(D(17000), "single", y), 238)
    checkeq("15 case 10 %d single line 42 65,000 = 2,100, hoh = 1,173" % y,
          (ref.nj_tax(D(65000), "single", y), ref.nj_tax(D(65000), "hoh", y)), (2100, 1173))
    for x in (0, 4999, 15000, 50000, 70025, 75000, 99999, 150000, 600000, 1200000):
        checkeq("invariant 7 %d NJ single = separate, hoh = joint at %d" % (y, x),
              (ref.nj_tax(D(x), "single", y) - ref.nj_tax(D(x), "separate", y),
               ref.nj_tax(D(x), "hoh", y) - ref.nj_tax(D(x), "joint", y)), (0, 0))
    # thresholds (15 S13: 10,000 single and separate, 20,000 hoh; "or less")
    _r = fs(y, "separate", [("NJ", 10000), ("none", 0)])
    checkeq("15 case 3 %d separate line 29 10,000: no tax" % y, rv(_r, 0)["nj_tax_before_credits"], 0)
    _r = fs(y, "separate", [("NJ", 10001), ("none", 0)])
    checkeq("15 case 4 %d separate line 29 10,001: line 43 126" % y, rv(_r, 0)["nj_tax_before_credits"], 126)
    _r = fs(y, "single", [("NJ", 18000)])
    checkeq("15 case 5 %d single line 29 18,000: 238" % y, _r["values"]["nj_tax_before_credits"], 238)
    _r = fs(y, "hoh", [("NJ", 18000)], deps=(8,))
    checkeq("15 case 6 %d hoh line 29 18,000: line 43 0, line 42 15,500" % y,
          (_r["values"]["nj_tax_before_credits"], _r["values"]["nj_taxable_income"]), (0, 15500))
    _r = fs(y, "hoh", [("NJ", 20001)], deps=(8,))
    checkeq("%d hoh line 29 20,001: tax on 17,501" % y, _r["values"]["nj_tax_before_credits"],
          int(ref.rhu(D("17525") * D("0.014"))))
    # property tax (15 Worksheets H and I; separate: half the household tax, cap 7,500, compare and credit 25)
    _r = fs(y, "single", [("NJ", 12000)], propertyTax=3000)
    checkeq("15 case 7 %d single: credit 50, line 42 11,000, line 43 154" % y,
          (_r["values"]["nj_property_credit"], _r["values"]["nj_taxable_income"], _r["values"]["nj_tax_before_credits"]),
          (50, 11000, 154))
    _r = fs(y, "separate", [("NJ", 12000), ("none", 0)], propertyTax=6000)
    checkeq("15 case 8 %d separate: deduction 3,000, line 42 8,000, line 43 112" % y,
          (rv(_r, 0)["nj_property_deduction"], rv(_r, 0)["nj_taxable_income"], rv(_r, 0)["nj_tax_before_credits"],
           rv(_r, 0)["nj_property_credit"]), (3000, 8000, 112, 0))
    checkeq("15 case 8 %d return B line 29 0: no property benefit" % y,
          (rv(_r, 1)["nj_property_deduction"], rv(_r, 1)["nj_property_credit"]), (0, 0))
    _r = fs(y, "separate", [("NJ", 81000), ("none", 0)], propertyTax=20000)
    checkeq("15 case 9 %d separate cap 7,500: line 43 2,515" % y,
          (rv(_r, 0)["nj_property_deduction"], rv(_r, 0)["nj_tax_before_credits"]), (7500, 2515))
    _r = fs(y, "hoh", [("NJ", 82500)], deps=(10,), propertyTax=20000)
    checkeq("15 case 10 %d hoh cap 15,000: line 42 65,000, line 43 1,173" % y,
          (_r["values"]["nj_taxable_income"], _r["values"]["nj_tax_before_credits"]), (65000, 1173))
    # separate credit 25: half of 2,000 = 1,000; tax(10,000) 140 vs tax(11,000) 154, difference 14 < 25
    _r = fs(y, "separate", [("NJ", 12000), ("none", 0)], propertyTax=2000)
    checkeq("%d separate property credit 25" % y, (rv(_r, 0)["nj_property_credit"], rv(_r, 0)["nj_total_tax"]), (25, 129))
    # property share does not move New Jersey line 40a (one-half on each return whoever paid)
    _r = fs(y, "separate", [("NJ", 80000), ("NJ", 80000)], propertyTax=10000, allocation={"propertyTaxShareA": 1})
    checkeq("%d separate NJ line 40a half each whatever the share" % y,
          (rv(_r, 0)["nj_property_deduction"], rv(_r, 1)["nj_property_deduction"]), (5000, 5000))
    checkeq("%d separate federal property tax follows the share" % y,
          (rv(_r, 0)["fed_salt_deduction"] - rv(_r, 1)["fed_salt_deduction"]) > 0, True)
    # NJ child tax credit (15 cases 11 to 13)
    _r = fs(y, "separate", [("NJ", 26000), ("none", 0)], deps=({"age": 3, "claimedBy": 0}, {"age": 3, "claimedBy": 0}))
    checkeq("15 case 11 %d separate NJ child tax credit 0" % y, rv(_r, 0)["nj_ctc"], 0)
    _r = fs(y, "single", [("NJ", 27500)], deps=(3,))
    checkeq("15 case 12 %d single line 42 25,000 one child age 3" % y, (_r["values"]["nj_taxable_income"], _r["values"]["nj_ctc"]),
          (25000, 1000 if y == 2025 else 1250))
    _r = fs(y, "hoh", [("NJ", 82500)], deps=(4,))
    checkeq("15 case 13 %d hoh line 42 80,000 one child age 4" % y, (_r["values"]["nj_taxable_income"], _r["values"]["nj_ctc"]),
          (80000, 200 if y == 2025 else 250))
    # exemptions: no spouse exemption for one-person or separate returns
    _r = fs(y, "single", [("NJ", 50000), ("NJ", 50000)])
    checkeq("%d single NJ exemptions 1,000 (spouses[1] ignored)" % y, _r["values"]["nj_exemptions"], 1000)
    # credit for New York tax per return: only the NY worker's return has NJ-COJ
    _r = fs(y, "separate", [("NY", 100000), ("NJ", 100000)])
    checkeq("%d separate NJ-COJ only on the New York worker's return" % y,
          (rv(_r, 0)["nj_coj_credit"] > 0, rv(_r, 1)["nj_coj_credit"], rv(_r, 0)["nj_income_taxed_by_ny"]),
          (True, 0, 100000))

# ---------------- Form 2441 and the dependent care FSA ----------------
for y, cap in ((2025, 2500), (2026, 3750)):
    _r = fs(y, "separate", [("NJ", 80000), ("NJ", 60000)], deps=({"age": 4, "claimedBy": 0},), childcare=10000,
            dcfsa={"amount": 5000, "spouse": 0})
    checkeq("%d separate FSA: line 21 %d, line 26 taxable" % (y, cap),
          (_r["detail"]["returns"][0]["form2441_part3"][21], _r["detail"]["returns"][0]["line1e"]), (cap, 5000 - cap))
    checkeq("%d separate FSA: excess added to Spouse 1 box 1 only" % y,
          (rv(_r, 0)["fed_wages"], rv(_r, 1)["fed_wages"]), (75000 + 5000 - cap, 60000))
    checkeq("%d separate: no care credit" % y, (rv(_r, 0)["fed_care_credit"], rv(_r, 0)["nj_care_credit"]), (0, 0))
    # FSA spouse claims no child under 13: line 16 = 0, all taxable, warning
    _r = fs(y, "separate", [("NJ", 80000), ("NJ", 60000)], deps=({"age": 4, "claimedBy": 1},), childcare=10000,
            dcfsa={"amount": 5000, "spouse": 0})
    checkeq("%d separate FSA spouse with no child: whole FSA taxable" % y, _r["detail"]["returns"][0]["line1e"], 5000)
    checkeq("%d separate FSA spouse with no child: warning" % y,
          "Spouse 1 claims no child under 13, so the dependent care FSA is taxable on Spouse 1's separate return." in
          _r["warnings"], True)
    # one-person: lines 18 and 19 own box 1; line 21 full exclusion
    _r = fs(y, "single", [("NJ", 4000)], deps=(4,), childcare=10000, dcfsa={"amount": 5000, "spouse": 1})
    checkeq("%d single FSA: line 19 = own box 1, dcfsa.spouse ignored" % y,
          (_r["detail"]["form2441_part3"][18], _r["detail"]["form2441_part3"][19]), (0, 0))
    _r = fs(y, "hoh", [("NJ", 60000)], deps=(4,), childcare=10000, dcfsa={"amount": 5000, "spouse": 0})
    checkeq("%d hoh FSA: line 1e 0, care credit on the rest" % y,
          (_r["detail"]["line1e"], _r["detail"]["form2441_line3"]), (0, 0))   # line 29 = 3,000 - 5,000 < 0

# ---------------- statuses, warnings, allocation, claimants ----------------
_base = {"year": 2025, "spouses": [{"workState": "NY", "salary": 120000}, {"workState": "NJ", "salary": 50000}],
         "dependents": [{"age": 5}], "interest": 1000, "propertyTax": 9000}
_j0 = ref.compute(dict(_base))
_j1 = ref.compute(dict(_base, filingStatus="joint"))
checkeq("invariant 1: joint == missing filingStatus", (_j0["values"], sorted(_j0["warnings"])), (_j1["values"], sorted(_j1["warnings"])))
_u = ref.compute(dict(_base, filingStatus="married"))
checkeq("unknown filingStatus: joint values", _u["values"], _j0["values"])
checkeq("unknown filingStatus: warning", _u["warnings"], ['Unknown filing status "married"; married filing jointly used.'])
checkeq("unknown filingStatus: result says joint", _u["filingStatus"], "joint")
_s0 = ref.compute(dict(_base, filingStatus="single", dependents=[]))
_s1 = ref.compute(dict(_base, filingStatus="single", dependents=[],
                       spouses=[_base["spouses"][0], {"workState": "XX", "salary": -5, "hsa": "abc"}],
                       dcfsa={"amount": 0, "spouse": 1}, allocation={"investmentShareA": 7}))
checkeq("invariant 2: single ignores spouses[1], dcfsa.spouse, allocation", (_s0["values"], sorted(_s0["warnings"])),
      (_s1["values"], sorted(_s1["warnings"])))
_hh = ref.compute(dict(_base, filingStatus="hoh", dependents=[]))
checkeq("invariant 9: hoh no dependents warning", _hh["warnings"],
      ["Head of household needs a qualifying person, but no dependents are entered; computed as head of household anyway."])
checkeq("invariant 9: hoh no dependents uses hoh standard deduction", _hh["values"]["fed_std_deduction"], 23625)
_r = ref.compute(dict(_base, filingStatus="single", spouses=[{"workState": "NJ", "salary": 50000, "healthFsa": 100,
                                                                "hsa": 100}]))
checkeq("check 9 one-person wording", "Health FSA and HSA both entered: a general-purpose health FSA normally blocks HSA "
      "contributions; only a limited-purpose FSA allows both." in _r["warnings"], True)
_r = ref.compute(dict(_base, filingStatus="separate", allocation={"investmentShareA": 1.5, "mortgageShareA": -2,
                                                                     "donationShareA": "x"}))
checkeq("allocation clamps and warnings", [w for w in _r["warnings"] if w.startswith("allocation")],
      ["allocation.investmentShareA must be between 0 and 1; set to 1.", "allocation.mortgageShareA must be between 0 "
       "and 1; set to 0."])
checkeq("allocation investment share 1: return B no interest", rv(_r, 1)["investment_income"], 0)
_r = ref.compute(dict(_base, filingStatus="separate", dependents=[{"age": 5, "claimedBy": 2}, {"age": 7}]))
checkeq("default claimant: higher preliminary AGI (Spouse 1) and invalid claimedBy warning",
      (_r["detail"]["claimedBy"], [w for w in _r["warnings"] if w.startswith("Dependent 1")]),
      ([0, 0], ["Dependent 1 has no valid claimant; claimed by Spouse 1."]))
_r = ref.compute(dict(_base, filingStatus="separate", spouses=[{"workState": "NJ", "salary": 50000},
                                                               {"workState": "NJ", "salary": 50000}]))
checkeq("default claimant tie: Spouse 1", _r["detail"]["claimedBy"], [0])
_r = ref.compute(dict(_base, filingStatus="separate", spouses=[{"workState": "NJ", "salary": 40000},
                                                               {"workState": "NJ", "salary": 50000}]))
checkeq("default claimant: Spouse 2 with higher AGI", _r["detail"]["claimedBy"], [1])
# allocation: each share rounded to the cent separately
_r = ref.compute({"year": 2025, "filingStatus": "separate", "spouses": [{"workState": "NJ", "salary": 50000},
                  {"workState": "NJ", "salary": 50000}], "interest": 1001, "allocation": {"investmentShareA": 0.3333}})
checkeq("allocation split 1,001 x 0.3333 = 333.63 / 667.37",
      (rv(_r, 0)["investment_income"], rv(_r, 1)["investment_income"], _r["values"]["investment_income"]), (334, 667, 1001))
_r = ref.compute({"year": 2025, "filingStatus": "separate", "spouses": [{"workState": "NJ", "salary": 30000},
                  {"workState": "NJ", "salary": 30000}], "donations": 50000})
checkeq("check 12 per return: donation warning names each spouse",
      sorted(w for w in _r["warnings"] if "donations above" in w),
      sorted("%s donations above 60%% of federal AGI on the separate return; clamped (carryovers not modelled)" % t
             for t in ("Spouse 1", "Spouse 2")))

# ---------------- invariants 3 to 6 and 8 on seeded households ----------------
import random as _random  # noqa: E402


def _fs_rand(rng, y):
    sp = []
    for _ in range(2):
        ws = rng.choice(["NY", "NJ", "NJ", "none"])
        sal = 0 if ws == "none" else rng.choice([20000, 60000, 130000, 260000, 600000]) + rng.randint(0, 9999)
        sp.append({"workState": ws, "salary": sal, "k401": rng.choice([0, 5000, 23000]),
                   "healthPremiums": rng.choice([0, 2400])})
    deps = [{"age": rng.randint(0, 20), "claimedBy": rng.randint(0, 1)} for _ in range(rng.randint(0, 3))]
    return {"year": y, "filingStatus": "separate", "spouses": sp, "dependents": deps,
            "childcare": rng.choice([0, 4000, 12000]), "dcfsa": {"amount": rng.choice([0, 3000, 5000]),
                                                                 "spouse": rng.randint(0, 1)},
            "interest": rng.choice([0, 500, 20000]), "ordDividends": 3000, "qualDividends": 2000,
            "ltGains": rng.choice([0, 15000, 200000]), "propertyTax": rng.choice([0, 9000, 18000]),
            "mortgageInterest": rng.choice([0, 15000]), "donations": rng.choice([0, 3000, 40000]),
            "allocation": {"investmentShareA": rng.choice([0, 0.25, 0.5, 1]), "propertyTaxShareA": rng.choice([0, 0.5, 1]),
                           "mortgageShareA": rng.choice([0.5, 1]), "donationShareA": rng.choice([0, 0.5]),
                           "childcareSpouse": rng.randint(0, 1)}}


def _fs_swap(inp):
    out = copy.deepcopy(inp)
    out["spouses"] = [out["spouses"][1], out["spouses"][0]]
    for d_ in out["dependents"]:
        d_["claimedBy"] = 1 - d_["claimedBy"]
    out["dcfsa"]["spouse"] = 1 - out["dcfsa"]["spouse"]
    a = out["allocation"]
    for k in ("investmentShareA", "propertyTaxShareA", "mortgageShareA", "donationShareA"):
        a[k] = float(D(1) - D(str(a[k])))
    a["childcareSpouse"] = 1 - a["childcareSpouse"]
    return out


def _ab(k):
    return k[:-2] + "_b" if k.endswith("_a") else k[:-2] + "_a" if k.endswith("_b") else k


_rng = _random.Random(20261210)
_bad = {"swap": [], "sum": [], "gross": [], "pair": []}
N_FS = 300
for _n in range(N_FS):
    _inp = _fs_rand(_rng, Y2[_n % 2])
    r1, r2 = ref.compute(_inp), ref.compute(_fs_swap(_inp))
    for r in (0, 1):
        for k, x in rv(r1, r).items():
            if rv(r2, 1 - r)[_ab(k)] != x:
                _bad["swap"].append((_n, r, k))
    for k, x in r1["values"].items():      # household _a / _b keys exchange too
        if r2["values"][_ab(k)] != x:
            _bad["swap"].append((_n, "household", k))
    for k, x in r1["values"].items():
        if k not in ref.SEPARATE_SPECIAL and x != rv(r1, 0)[k] + rv(r1, 1)[k]:
            _bad["sum"].append((_n, k))
    jv = ref.compute(dict(_inp, filingStatus="joint"))["values"]
    if r1["values"]["gross_income"] != jv["gross_income"] or any(
            r1["values"][k] != jv[k] for k in jv
            if k.startswith(("ss_", "medicare_", "ny_sdi_", "ny_pfl_", "nj_ui_", "nj_tdi_", "nj_fli_", "payroll_total"))):
        _bad["gross"].append(_n)
    if rv(r1, 0)["fed_itemizes"] != rv(r1, 1)["fed_itemizes"]:
        _bad["pair"].append(_n)
    if (_inp["spouses"][0]["workState"] == "NY" and _inp["spouses"][1]["workState"] == "NY" and
            rv(r1, 0)["ny_itemizes"] != rv(r1, 1)["ny_itemizes"]):
        _bad["pair"].append(_n)
checkeq("invariant 3: separate swap symmetry on %d seeded households (first: %s)" % (N_FS, _bad["swap"][:2]), len(_bad["swap"]), 0)
checkeq("invariant 4: household sums = returns[0] + returns[1] (first: %s)" % _bad["sum"][:2], len(_bad["sum"]), 0)
checkeq("invariant 5: separate gross income and payroll = joint (first: %s)" % _bad["gross"][:2], len(_bad["gross"]), 0)
checkeq("invariant 6: pair rule same choice on both returns (first: %s)" % _bad["pair"][:2], len(_bad["pair"]), 0)

# invariant 8: single equals return A of a separate household where Spouse 2 has nothing
_bad = []
for y in Y2:
    for sal in (30000, 60000, 90000, 118000):
        for ws in ("NJ", "NY"):
            for interest in (0, 2500):
                kw = {"interest": interest, "ordDividends": 1000, "qualDividends": 600, "ltGains": 1500,
                      "mortgageInterest": 2000, "donations": 300}
                s = fs(y, "single", [(ws, sal, {"k401": 3000})], **kw)
                if ws == "NY" and s["values"]["fed_agi"] <= 32000:
                    continue   # household credit tables 1 and 3 differ, and New York tax feeds federal 5a and NJ-COJ
                m = fs(y, "separate", [(ws, sal, {"k401": 3000}), ("none", 0)], allocation={
                    "investmentShareA": 1, "propertyTaxShareA": 1, "mortgageShareA": 1, "donationShareA": 1}, **kw)
                for k, x in s["values"].items():
                    if k.startswith(("fed_", "nj_", "ss_", "medicare_", "ny_sdi", "ny_pfl")) or k == "payroll_total":
                        if rv(m, 0)[k] != x:
                            _bad.append((y, sal, ws, interest, k, x, rv(m, 0)[k]))
                for k in ("ny_tax", "ny_taxable_income", "ny_tax_before_credits", "ny_deduction"):
                    if rv(m, 0)[k] != s["values"][k]:
                        _bad.append((y, sal, ws, interest, k))
checkeq("invariant 8: single = separate return A when Spouse 2 has nothing (first: %s)" % _bad[:2], len(_bad), 0)

# ---------------- separate: New York return by work state alone (spec section 1 table, section 8) ----------------
# A spouse with workState "NY" has a New York return whatever the pay; the pair rule applies whenever both are "NY".
_NY_ZERO_KEYS = ("ny_source_income", "ny_deduction", "ny_exemptions", "ny_taxable_income", "ny_tax_before_credits",
                 "ny_credits", "ny_base_tax", "ny_income_pct", "ny_tax")


def _ny_zero_lines(v):
    return {k: v[k] for k in _NY_ZERO_KEYS}


_NY_KW = {"interest": 20000, "ordDividends": 3000, "qualDividends": 2000, "allocation": {"investmentShareA": 0.5}}
for y in Y2:
    for partner in (("none", 0), ("NJ", 60000), ("NY", 60000), ("NY", 0)):
        for extra, want_item in (({}, False), ({"donations": 40000, "propertyTax": 12000,
                                                "allocation": {"investmentShareA": 0.5, "donationShareA": 0}}, True)):
            kw = dict(_NY_KW, **extra)
            res = fs(y, "separate", [("NY", 0), partner], **kw)
            a, b = rv(res, 0), rv(res, 1)
            tag = "separate %d NY salary 0 next to %s %d%s" % (y, partner[0], partner[1], " itemizing" if extra else "")
            checkeq(tag + ": A New York Federal column = A federal AGI", (a["ny_federal_agi"], a["ny_source_income"]),
                    (a["fed_agi"], 0))
            checkeq(tag + ": A New York tax 0 with no New York income", (a["ny_tax"], a["ny_income_pct"], a["ny_balance"]),
                    (0, 0, 0))
            # draft Review log ruling: zero New York source income reports as today's joint return (only the Federal
            # column filled); ny_itemizes is the pair choice when both are "NY", else false
            checkeq(tag + ": A every other New York line 0 (as joint)", _ny_zero_lines(a), {k: 0 for k in _NY_ZERO_KEYS})
            if partner[0] != "NY":
                checkeq(tag + ": A ny_itemizes false without a pair", a["ny_itemizes"], False)
                checkeq(tag + ": B has no New York return", [(k, x) for k, x in b.items()
                                                             if k.startswith("ny_") and x not in (0, False)], [])
            else:
                # A contributes 0 tax under both cases, so B's return decides; both New York incomes 0 ties to standard
                checkeq(tag + ": pair rule same New York choice", (a["ny_itemizes"], b["ny_itemizes"]),
                        (want_item, want_item) if partner[1] > 0 else (False, False))
                if partner[1] > 0 and not want_item:
                    checkeq(tag + ": A 0, B standard 8,000", (a["ny_deduction"], b["ny_deduction"]), (0, 8000))
                if partner[1] == 0:
                    checkeq(tag + ": B every other New York line 0 too", _ny_zero_lines(b),
                            {k: 0 for k in _NY_ZERO_KEYS})

# both in New York, Spouse 1's New York wages cut to 0 by pre-tax deductions (the reported household)
_sym = ref.compute({
    "year": 2025, "filingStatus": "separate",
    "spouses": [{"workState": "NY", "salary": 6697.16, "k401": 6697.16, "healthPremiums": 506.98},
                {"workState": "NY", "salary": 21900.75}],
    "dependents": [{"age": 0}], "childcare": 6840.03, "interest": 1001, "ordDividends": 11.75, "qualDividends": 3.37,
    "ltGains": 23.01, "donations": 32167.2, "propertyTax": 5203.51,
    "allocation": {"investmentShareA": 0.3333, "propertyTaxShareA": 1.4, "mortgageShareA": "0.5", "childcareSpouse": 1}})
checkeq("separate both NY, Spouse 1 New York wages 0: same ny_itemizes (pair rule itemizes)",
        (rv(_sym, 0)["ny_itemizes"], rv(_sym, 1)["ny_itemizes"]), (True, True))
checkeq("separate both NY, Spouse 1 New York wages 0: A Federal column kept, tax 0",
        (rv(_sym, 0)["ny_source_income"], rv(_sym, 0)["ny_federal_agi"] == rv(_sym, 0)["fed_agi"], rv(_sym, 0)["ny_tax"]),
        (0, True, 0))
for y in Y2:
    for itemizing in (False, True):
        kw = dict(_NY_KW, donations=40000 if itemizing else 0, propertyTax=12000 if itemizing else 0,
                  allocation={"investmentShareA": 0.5, "donationShareA": 0})
        res = fs(y, "separate", [("NY", 20000, {"k401": 20000}), ("NY", 70000)], **kw)
        a, b = rv(res, 0), rv(res, 1)
        tag = "separate %d both NY, A New York wages cut to 0%s" % (y, " itemizing" if itemizing else "")
        checkeq(tag + ": A New York column 0, Federal column = A federal AGI",
                (a["ny_source_income"], a["ny_federal_agi"] == a["fed_agi"], a["ny_tax"]), (0, True, 0))
        checkeq(tag + ": same ny_itemizes", (a["ny_itemizes"], b["ny_itemizes"]), (itemizing, itemizing))
        checkeq(tag + ": A every other New York line 0 (as joint)", _ny_zero_lines(a), {k: 0 for k in _NY_ZERO_KEYS})
        # with a dependent on A's return: still 0 deduction and 0 exemptions on A; B's lines computed
        res = fs(y, "separate", [("NY", 20000, {"k401": 20000}), ("NY", 70000)],
                 deps=[{"age": 10, "claimedBy": 0}], **kw)
        a, b = rv(res, 0), rv(res, 1)
        checkeq(tag + " with a dependent on A: same ny_itemizes", (a["ny_itemizes"], b["ny_itemizes"]),
                (itemizing, itemizing))
        checkeq(tag + " with a dependent on A: A deduction and exemptions 0",
                (a["ny_deduction"], a["ny_exemptions"], a["ny_taxable_income"]), (0, 0, 0))
        checkeq(tag + " with a dependent on A: B deduction computed",
                b["ny_deduction"] > 8000 if itemizing else b["ny_deduction"] == 8000, True)


# ---------------- AMT and the 2026 itemized limitation (spec section 6, research 25) ----------------
# Itemizers in 2026: Form 6251 line 3 = -R, R = Schedule A total before the limitation (D) minus line 18.
# Every household below has property tax 12,000, so SALT sits at the phased-down floor (10,000; 5,000 separate).
# Part III uses QDCG line 5 (ordinary taxable income) for lines 20 and 27. Rates: 26% up to 244,500 (separate 122,250).
AMT_R_WARN = ("AMT left out the itemized deduction limitation of $%s, as the law says; the IRS draft 2026 Form 6251 "
              "has no line for this and would give a higher tax.")


def amt_warnings(res):
    return [w for w in res["warnings"] if w.startswith("AMT left out")]


def amt_lines(res, r=None):
    v = res["values"] if r is None else rv(res, r)
    d = res["detail"] if r is None else res["detail"]["returns"][r]
    return (v["fed_itemizes"], v["fed_itemized_total"], v["fed_taxable_income"], v["fed_regular_tax"],
            d["f6251_line2a"], d["f6251_line3"], d["amti"], v["fed_amt"])


# Research 25 worked example (single, AGI 1,000,000 wages, taxes 10,000, mortgage 30,000, gifts after floor 15,000):
# D 55,000; R = 5.4% x min(55,000, 359,400) = 2,970; line 18 52,030; TI 947,970;
# regular 947,970 x 37% - 44,042.75 = 306,706.15 -> 306,706.
# AMTI 1,000,000 - 52,030 + 10,000 - 2,970 = 955,000 (draft literally: 957,970); exemption 0;
# tentative min tax 955,000 x 28% - 4,890 = 262,510 (without line 3: 263,341.60, still below regular) -> AMT 0, no warning.
_r = fs(2026, "single", [("NJ", 1000000)], donations=20000, mortgageInterest=30000, propertyTax=12000)
checkeq("amtR research 25 worked example", amt_lines(_r), (True, 52030, 947970, 306706, 10000, -2970, 955000, 0))
checkeq("amtR research 25 worked example: AMT 0 both ways, no warning", amt_warnings(_r), [])

# Joint: salary 200,000, LTG 1,450,000, mortgage 60,000 -> AGI 1,650,000. D 70,000; R = 5.4% x 70,000 = 3,780;
# line 18 66,220; TI 1,583,780; QDCG: line 5 133,780, 15% on 613,700 - 133,780 = 479,920 (71,988), 20% on 970,080
# (194,016), tax on 133,780 = 133,780 x 22% - 10,576 = 18,855.60 -> regular 284,859.60 -> 284,860.
# AMTI 1,650,000 - 66,220 + 10,000 - 3,780 = 1,590,000; exemption 140,200 - 50% x 590,000 < 0 -> 0; line 6 1,590,000.
# Part III: line 17 = 1,590,000 - 1,450,000 = 140,000 x 26% = 36,400; + 71,988 + 194,016 = 302,404
# (line 39 1,590,000 x 28% - 4,890 = 440,310); AMT 302,404 - 284,860 = 17,544.
# Without line 3: AMTI 1,593,780, line 17 143,780 x 26% = 37,382.80 -> 37,383; 303,387 -> AMT 18,527 > 0: warning.
_r = fs(2026, "joint", [("NJ", 200000), ("none", 0)], ltGains=1450000, mortgageInterest=60000, propertyTax=12000)
checkeq("amtR 2026 joint AMT owed", amt_lines(_r), (True, 66220, 1583780, 284860, 10000, -3780, 1590000, 17544))
checkeq("amtR 2026 joint warning", amt_warnings(_r), [AMT_R_WARN % "3,780"])

# Single inside the exemption phase-out: salary 160,000, LTG 490,000, mortgage 40,000 -> AGI 650,000. D 50,000;
# R = 5.4% x min(50,000, 650,000 - 640,600 = 9,400) = 507.60; line 18 = round(49,492.40) = 49,492, so R = 508.
# TI 600,508; QDCG line 5 110,508: 15% on 545,500 - 110,508 = 434,992 (65,248.80), 20% on 55,008 (11,001.60),
# 110,508 x 22% - 5,288 = 19,119.92 -> regular 95,370.32 -> 95,370.
# AMTI 650,000 - 49,492 + 10,000 - 508 = 610,000; exemption 90,100 - 50% x 110,000 = 35,100; line 6 574,900.
# Part III: line 17 84,900 x 26% = 22,074; 15% part 65,249; 20% part 11,002; line 38 98,325 (< line 39 156,082).
# AMT 98,325 - 95,370 = 2,955. Without line 3: AMTI 610,508, exemption 34,846, line 17 85,662 -> 22,272, AMT 3,153
# (the 508 cut is worth 508 x 26% x 1.5 = 198.12 inside the phase-out).
_r = fs(2026, "single", [("NJ", 160000)], ltGains=490000, mortgageInterest=40000, propertyTax=12000)
checkeq("amtR 2026 single in exemption phase-out", amt_lines(_r),
        (True, 49492, 600508, 95370, 10000, -508, 610000, 2955))
checkeq("amtR 2026 single phase-out exemption 35,100", ref.form6251(
    2026, D(650000), D(49492), D(10000), True, ref.qdcgt(2026, D(600508), D(0), D(490000), "single"), D(95370),
    "single", D(-508))["exemption"], 35100)
checkeq("amtR 2026 single warning", amt_warnings(_r), [AMT_R_WARN % "508"])

# Head of household (one dependent): salary 200,000, LTG 800,000, mortgage 45,000 -> AGI 1,000,000. D 55,000;
# R = 2,970; line 18 52,030; TI 947,970; QDCG line 5 147,970: 15% on 579,600 - 147,970 = 431,630 (64,744.50),
# 20% on 368,370 (73,674), 147,970 x 22% - 7,099 = 26,299.80 -> regular 164,718.30 -> 164,718.
# AMTI 955,000; exemption 0; line 17 155,000 x 26% = 40,300 + 64,745 + 73,674 = 178,719 -> AMT 14,001.
# Without line 3: line 17 157,970 x 26% = 41,072.20 -> 41,072; 179,491 -> AMT 14,773.
_r = fs(2026, "hoh", [("NJ", 200000)], deps=[10], ltGains=800000, mortgageInterest=45000, propertyTax=12000)
checkeq("amtR 2026 hoh AMT owed", amt_lines(_r), (True, 52030, 947970, 164718, 10000, -2970, 955000, 14001))
checkeq("amtR 2026 hoh warning", amt_warnings(_r), [AMT_R_WARN % "2,970"])

# Separate, past the line 4 add-back zero point (all shares on Spouse 1, Spouse 2 no income):
# salary 200,000, LTG 700,000, mortgage 30,000 -> AGI 900,000. Line 5e = min(10,000 / 2, 5d) = 5,000; D 35,000;
# R = 5.4% x min(35,000, 900,000 - 384,350) = 1,890; line 18 33,110; TI 866,890; QDCG line 5 166,890:
# 15% on 306,850 - 166,890 = 139,960 (20,994), 20% on 560,040 (112,008), 166,890 x 24% - 7,402 = 32,651.60
# -> regular 165,653.60 -> 165,654.
# Line 4 before the add-back 900,000 - 33,110 + 5,000 - 1,890 = 870,000; add min(50% x (870,000 - 640,200),
# 70,100) = 70,100 -> 940,100; exemption 0; line 17 240,100 x 28% - 2,445 = 64,783; + 20,994 + 112,008 = 197,785
# -> AMT 32,131. Without line 3: 871,890 -> 941,990, line 17 241,990 -> 65,312.20 -> 65,312; AMT 32,660.
_r = fs(2026, "separate", [("NJ", 200000), ("none", 0)], ltGains=700000, mortgageInterest=30000, propertyTax=12000,
        allocation={"investmentShareA": 1, "propertyTaxShareA": 1, "mortgageShareA": 1, "donationShareA": 1})
checkeq("amtR 2026 separate past add-back zero point", amt_lines(_r, 0),
        (True, 33110, 866890, 165654, 5000, -1890, 940100, 32131))
checkeq("amtR 2026 separate: pair choice itemize, Spouse 2 AMT 0, household AMT",
        (_r["detail"]["pairChoice"]["federal"], rv(_r, 1)["fed_amt"], _r["values"]["fed_amt"]),
        ("itemize", 0, 32131))
checkeq("amtR 2026 separate warning once", amt_warnings(_r), [AMT_R_WARN % "1,890"])

# Warning without AMT: single, salary 330,000, LTG 322,000, mortgage 40,000 -> AGI 652,000. D 50,000;
# R = 5.4% x 11,400 = 615.60, line 18 = round(49,384.40) = 49,384, R = 616; TI 602,616; QDCG line 5 280,616:
# 15% on 264,884 (39,732.60), 20% on 57,116 (11,423.20), 280,616 x 35% - 31,230.75 = 66,984.85 -> 118,140.65 -> 118,141.
# AMTI 612,000; exemption 90,100 - 56,000 = 34,100; line 6 577,900; line 17 255,900 x 28% - 4,890 = 66,762;
# + 39,733 + 11,423 = 117,918 < 118,141 -> AMT 0. Without line 3: AMTI 612,616, exemption 33,792, line 17 256,824
# -> 67,020.72 -> 67,021; 118,177 > 118,141 -> AMT 36 under the draft form, so the warning shows.
_r = fs(2026, "single", [("NJ", 330000)], ltGains=322000, mortgageInterest=40000, propertyTax=12000)
checkeq("amtR 2026 single AMT 0 only with line 3", amt_lines(_r),
        (True, 49384, 602616, 118141, 10000, -616, 612000, 0))
checkeq("amtR 2026 single warning without AMT", amt_warnings(_r), [AMT_R_WARN % "616"])

# Itemizer with R > 0 and AMT 0 both ways: the 09 6251 household above (joint 900,000 wages, mortgage 50,000).
_r = fs(2026, "joint", [("NJ", 900000), ("none", 0)], mortgageInterest=50000)
checkeq("amtR 2026 joint R 3,240, AMT 0 both ways, no warning",
        (_r["detail"]["f6251_line3"], _r["values"]["fed_amt"], amt_warnings(_r)), (-3240, 0, []))

# 2026 non-itemizer: single, salary 200,000, LTG 800,000, no Schedule A items besides SALT 10,000 < 16,100.
# Line 3 = 0; line 2a = 16,100, AMTI = 1,000,000 - 16,100 + 16,100 = 1,000,000; TI 983,900; QDCG line 5 183,900:
# 15% on 361,600 (54,240), 20% on 438,400 (87,680), 183,900 x 24% - 7,402 = 36,734 -> 178,654.
# Line 17 200,000 x 26% = 52,000 + 54,240 + 87,680 = 193,920 -> AMT 15,266, no warning (no limitation).
_r = fs(2026, "single", [("NJ", 200000)], ltGains=800000)
checkeq("amtR 2026 non-itemizer unchanged", amt_lines(_r)[0:1] + amt_lines(_r)[2:],
        (False, 983900, 178654, 16100, 0, 1000000, 15266))
checkeq("amtR 2026 non-itemizer no warning", amt_warnings(_r), [])

# 2025 control (no limitation, flag false): the joint household above in 2025. D = line 18 = 70,000; TI 1,580,000;
# QDCG line 5 130,000: 15% on 600,050 - 130,000 = 470,050 (70,507.50), 20% on 979,950 (195,990),
# 130,000 x 22% - 10,172 = 18,428 -> 284,925.50 -> 284,926. AMTI 1,580,000 + 10,000 = 1,590,000 (line 3 = 0);
# exemption 137,000 - 25% x (1,590,000 - 1,252,700) = 52,675; line 6 1,537,325; line 17 87,325 x 26% = 22,704.50
# -> 22,705; + 70,508 + 195,990 = 289,203 -> AMT 4,277.
_r = fs(2025, "joint", [("NJ", 200000), ("none", 0)], ltGains=1450000, mortgageInterest=60000, propertyTax=12000)
checkeq("amtR 2025 joint unchanged", amt_lines(_r), (True, 70000, 1580000, 284926, 10000, 0, 1590000, 4277))
checkeq("amtR 2025 no warning", amt_warnings(_r), [])
checkeq("amtR flag by year", (ref.PARAMS[2025]["amt_removes_itemized_limitation"],
                              ref.PARAMS[2026]["amt_removes_itemized_limitation"]), (False, True))
for _st in ("joint", "single", "hoh", "separate"):
    checkeq("amtR flag 2026 %s" % _st, ref.SP(2026, _st)["fed"]["amt_removes_limit"], True)


# =====================================================================================================================
# Where the household lives (docs/spec.md, "draft"): IT-201, city, Yonkers, IT-112-R, NJ-1040NR. Sections 8 to 13 and
# 15 keep their numbers; draft 14.1 to 14.6 are spec 14.5 to 14.10; rulings are folded into docs/decisions.md.
# Expected values are worked by hand from the official forms quoted in research 18, 19, 20, 23 (arithmetic shown).
# =====================================================================================================================
def R0(x):
    """Half-up whole dollars, for hand arithmetic written out below."""
    return D(str(x)).quantize(D(1), rounding="ROUND_HALF_UP")


def nyh(year, status, home, spouses, deps=(), **kw):
    inp_ = {"home": home} if home is not None else {}
    inp_.update(kw)
    return fs(year, status, spouses, deps, **inp_)


def V(res, *keys):
    return tuple(res["values"][k] for k in keys)


# ---------------- research 23: four hand-prepared 2025 households, every listed line ----------------
_a = nyh(2025, "single", "NYC", [("NY", 36000, {"k401": 1000})], [2], childcare=6000, interest=200, donations=300)
checkeq("23a lines", V(_a, "fed_total_tax", "payroll_total", "ny_federal_agi", "ny_source_income", "ny_deduction",
                       "ny_exemptions", "ny_taxable_income", "ny_tax_before_credits", "ny_household_credit",
                       "ny_resident_credit", "ny_base_tax", "ny_escc", "ny_care_credit", "ny_eitc", "ny_tax"),
        (-3251, 2925, 35200, 35200, 8000, 1000, 26200, 1278, 0, 0, 1278, 1000, 744, 729, -1195))
checkeq("23a city lines", V(_a, "nyc_taxable_income", "nyc_tax_before_credits", "nyc_household_credit", "nyc_base_tax",
                            "nyc_school_credit", "nyc_eitc", "nyc_care_credit", "nyc_elimination_credit", "nyc_tax",
                            "yonkers_tax", "nj_total_tax", "total_tax", "ny_income_pct", "nj_nr_income_pct"),
        (26200, 905, 0, 905, 63 + 53, 365, 0, 141, 283, 0, 0, -1238, None, None))
checkeq("23a it213", [_a["detail"]["it201"]["it213"][k] for k in ("l1", "l3", "l5", "l6", "l7", "l8")],
        [1, 0, 1000, 35000, 0, 0])
checkeq("23a it216", [_a["detail"]["it216"][k] for k in ("l5", "l8", "l10", "l11", "l13", "l14")],
        [3000, 3000, D(".24"), 720, D("1.033"), 744])
checkeq("23a home and no warnings", (_a["home"], _a["warnings"]), ("NYC", []))
# 23 (a) line 62 check: 2,183 less refundable 3,095 = -912 = ny_tax + nyc_tax (draft invariant 15)
check("23a line 62 identity", _a["values"]["ny_tax"] + _a["values"]["nyc_tax"], 2183 - 3095)

_b = nyh(2025, "joint", "NY", [("NJ", 110000, {"k401": 8000}), ("NY", 70000, {"k401": 3000, "healthPremiums": 3000})],
         [3, 8], childcare=6000, interest=1500, ordDividends=2000, qualDividends=1500, ltGains=3000,
         propertyTax=14000, mortgageInterest=16000, donations=4000)
checkeq("23b lines", V(_b, "fed_total_tax", "payroll_total", "ny_tax", "nyc_tax", "yonkers_tax", "nj_total_tax",
                       "total_tax", "ny_deduction", "ny_itemizes", "ny_taxable_income", "ny_tax_before_credits",
                       "ny_resident_credit", "ny_credits", "ny_base_tax", "ny_income_taxed_by_nj", "ny_escc",
                       "ny_care_credit", "ny_eitc"),
        (12609, 14644, 2998, 0, 0, 3963, 34214, 34000, True, 136500, 7508, 3963, 3963, 3545, 102000, 307, 240, 0))
checkeq("23b NJ-1040NR", V(_b, "nj_gross_income", "nj_nr_source_income", "nj_exemptions", "nj_taxable_income",
                           "nj_tax_before_credits", "nj_nr_income_pct", "nj_total_tax", "nj_coj_credit",
                           "nj_property_deduction", "nj_uses_property_deduction", "nj_income_taxed_by_ny",
                           "fed_salt_deduction", "fed_itemizes"),
        (175500, 102000, 5000, 170500, 6818, 0.5812, 3963, 0, 0, False, 0, 22064, True))
checkeq("23b IT-112-R", [_b["detail"]["it112r"][k] for k in ("l22a", "l22b", "l24", "l25", "l26", "l27", "l30", "l33", "l34")],
        [172500, 102000, 3963, 7508, D("0.5913"), 4439, 3963, 7508, 3963])
checkeq("23b IT-213", [_b["detail"]["it201"]["it213"][k] for k in ("l1", "l3", "l5", "l6", "l7", "l8")],
        [1, 1, 1330, 172000, 62000, 1023])

_c = nyh(2025, "hoh", "Yonkers", [("NY", 95000, {"k401": 6000, "healthPremiums": 2400})], [5, 12], childcare=4000,
         interest=800, propertyTax=7500, mortgageInterest=9000, donations=1500)
checkeq("23c lines", V(_c, "fed_total_tax", "payroll_total", "ny_deduction", "ny_itemizes", "ny_taxable_income",
                       "ny_tax_before_credits", "ny_household_credit", "ny_base_tax", "ny_escc", "ny_care_credit",
                       "ny_eitc", "ny_tax", "yonkers_surcharge", "yonkers_earnings_tax", "yonkers_tax", "nyc_tax",
                       "nj_total_tax", "total_tax", "yonkers_wages_a"),
        (2113, 7470, 18000, True, 67400, 3459, 0, 3459, 462, 480, 0, 2517, 422, 0, 422, 0, 0, 12522, 0))

_d = nyh(2025, "joint", "NJ", [("NY", 85000, {"k401": 5000, "workInYonkers": True}), ("NJ", 60000, {"k401": 2000})],
         [10], interest=500, propertyTax=11000)
checkeq("23d lines", V(_d, "fed_total_tax", "payroll_total", "ny_tax_before_credits", "ny_income_pct", "ny_tax",
                       "yonkers_wages_a", "yonkers_wages_b", "yonkers_earnings_tax", "yonkers_tax", "nj_coj_credit",
                       "nj_income_taxed_by_ny", "nj_property_deduction", "nj_uses_property_deduction", "nj_total_tax",
                       "total_tax", "yonkers_surcharge", "ny_escc", "nyc_tax"),
        (11168, 11974, 6552, 0.5776, 3784, 80000, 0, 400, 400, 2354, 80000, 11000, True, 1722, 29048, 0, 0, 0))
checkeq("23d Yonkers cap basis (draft 8E.3, line 41 = 0)",
        [_d["detail"]["yonkers"]["y203"][k] for k in ("sum", "cap", "tax")], [400, 1097, 400])

# ---------------- research 28: NJ home, A Yonkers job, B other New York job (2025), hand-worked lines ----------------
# Payroll and total as research 28 Part 2: each payroll item rounded to whole dollars first (18,750; total 63,475).
_e = nyh(2025, "joint", "NJ", [("NY", 140000, {"workInYonkers": True}), ("NY", 95000)], [6, 9], interest=3000)
checkeq("28 federal", V(_e, "fed_wages", "fed_agi", "fed_std_deduction", "fed_salt_deduction", "fed_itemizes",
                        "fed_taxable_income", "fed_regular_tax", "fed_amt", "fed_ctc_nonrefundable", "fed_actc",
                        "fed_eitc", "fed_niit", "fed_addl_medicare", "fed_total_tax"),
        (235000, 238000, 31500, 14638, False, 206500, 35258, 0, 4400, 0, 0, 0, 0, 30858))
checkeq("28 payroll", V(_e, "ss_a", "medicare_a", "ny_sdi_a", "ny_pfl_a", "ss_b", "medicare_b", "ny_sdi_b", "ny_pfl_b",
                        "payroll_total"), (8680, 2030, 31, 355, 5890, 1378, 31, 355, 18750))
checkeq("28 IT-203", V(_e, "ny_federal_agi", "ny_source_income", "ny_deduction", "ny_exemptions", "ny_taxable_income",
                       "ny_tax_before_credits", "ny_household_credit", "ny_credits", "ny_base_tax", "ny_income_pct",
                       "ny_tax"), (238000, 235000, 16050, 2000, 219950, 13197, 0, 0, 13197, 0.9874, 13031))
checkeq("28 Y-203", V(_e, "yonkers_wages_a", "yonkers_earnings_tax", "yonkers_tax"), (140000, 700, 700))
checkeq("28 Yonkers limit", [_e["detail"]["yonkers"]["y203"][k] for k in ("sum", "cap", "tax")]
        + [_e["detail"]["yonkers"]["y203"]["basis"][k] for k in ("l39", "l40", "l46", "l63")],
        [700, 2210, 700, 13197, 0, 13197, 0])
checkeq("28 NJ-1040", V(_e, "nj_wages_a", "nj_wages_b", "nj_gross_income", "nj_exemptions", "nj_taxable_income",
                        "nj_property_deduction", "nj_tax_before_credits", "nj_income_taxed_by_ny", "nj_coj_credit",
                        "nj_property_credit", "nj_ctc", "nj_eitc", "nj_total_tax", "total_tax"),
        (140000, 95000, 238000, 5000, 233000, 0, 10800, 235000, 10664, 0, 0, 0, 136, 63475))
checkeq("28 NJ-COJ schedules", [(x["line1"], x["box9a"]) for x in _e["detail"]["nj_coj_schedules"]],
        [(140000, 8463), (95000, 5268)])
checkeq("28 no warnings", _e["warnings"], [])
# Part 3: same household, A's salary 28,000 (Y-203 exclusion 1,000; limit 893 does not apply)
_e3 = nyh(2025, "joint", "NJ", [("NY", 28000, {"workInYonkers": True}), ("NY", 95000)], [6, 9], interest=3000)
checkeq("28 part 3 Y-203", V(_e3, "yonkers_wages_a", "yonkers_earnings_tax", "yonkers_tax"), (28000, 135, 135))
checkeq("28 part 3 Yonkers limit", [_e3["detail"]["yonkers"]["y203"][k] for k in ("sum", "cap", "tax")]
        + [_e3["detail"]["yonkers"]["y203"]["basis"][k] for k in ("l39", "l46", "l63")],
        [135, 893, 135, 5727, 5727, 396])

# ---------------- research 18 worked examples A to I ----------------
for _y, _w in ((2025, 6292), (2026, 6181)):          # A: single, NY AGI 120,000, TI 112,000 (WS7)
    checkeq("18A %d" % _y, V(nyh(_y, "single", "NY", [("NY", 120000)]), "ny_taxable_income", "ny_tax_before_credits",
                             "ny_tax"), (112000, _w, _w))
for _y, _w in ((2025, 16013), (2026, 15947)):        # B: single, NY AGI 250,000, TI 242,000 (WS8)
    checkeq("18B %d" % _y, V(nyh(_y, "single", "NY", [("NY", 250000)]), "ny_tax_before_credits"), (_w,))
for _y, _w in ((2025, 18899), (2026, 18795)):        # C: hoh, NY AGI 300,000, TI 288,800 (WS13)
    checkeq("18C %d" % _y, V(nyh(_y, "hoh", "NYC", [("NY", 300000)]), "ny_tax_before_credits"), (_w,))
for _y, _w in ((2025, 4086), (2026, 4006)):          # D: hoh, NY AGI 90,000, TI 78,800 (rate schedule)
    checkeq("18D %d" % _y, V(nyh(_y, "hoh", "Yonkers", [("NY", 90000)]), "ny_tax_before_credits"), (_w,))
# E: MFJ TI 11,950 table row = 479; household credit table 2 FAGI 30,000 household 4 = 35; IT-215: 900 - min(479, 35)
check("18E line 39", ref.ny_line38(2025, D(30000), D(11950), "joint"), 479)
check("18E line 40", ref.ny_household_credit(D(30000), 4, "joint", 2025), 35)
check("18E IT-215", max(0, R0(D(3000) * ref.NY_RES[2025]["eitc_rate"]) - min(479, 35)), 865)
# F: Empire State child credit, MFJ, FAGI 123,456, children 2 and 8: 2025 1,330 - 215 = 1,115; 2026 1,500 - 215 = 1,285
check("18F 2025", ref.escc(2025, "joint", D(123456), [{"age": 2}, {"age": 8}])[0], 1115)
check("18F 2026", ref.escc(2026, "joint", D(123456), [{"age": 2}, {"age": 8}])[0], 1285)
check("18F line 8", ref.escc(2025, "joint", D(123456), [{"age": 2}, {"age": 8}])[1]["l8"], 215)
# G: single NY resident working only in NJ, wages 100,000: line 39 4,952; NJ-1040NR single: 99,000 table row
# midpoint 99,025 x .0637 - 2,126.25 = 4,181.64 -> 4,182, line 41 1.0000; IT-112-R: line 24 4,182, line 27 4,952 -> 4,182
_g = nyh(2025, "single", "NY", [("NJ", 100000)])
checkeq("18G", V(_g, "ny_tax_before_credits", "nj_tax_before_credits", "nj_total_tax", "ny_resident_credit", "ny_tax",
                 "nj_nr_income_pct"), (4952, 4182, 4182, 4182, 770, 1.0))
# H: IT-196, single 2025, AGI 400,000: line 49 = 28,973
check("18H IT-196 line 49", ref.it196(2025, D(400000), D(400000), D(12000), D(15000), D(20000), D(5000), "single")["line49"], 28973)
# I: 2026 care credit reading 1: MFJ one child, 5,000 paid, earned 40,000 and 10,000: 3,000 x 46.25% = 1,387.50 -> 1,388;
# at 200,000: 8.75% -> 262.50 -> 263; floor 4% from 219,000 -> 120
_k1 = [{"age": 5}]
for _agi, _w in ((50000, 1388), (200000, 263), (219000, 120), (250000, 120), (15000, 1650)):
    check("18I 606(c-2) AGI %d" % _agi, ref.ny_care_2026(2026, "joint", D(_agi), _k1, D(5000), D(0),
                                                       (D(40000), D(10000))), _w)
# full household for I: NYS home 2026, earners 40,000 / 10,000, child 5, childcare 5,000 -> ny_care_credit 1,388
_i = nyh(2026, "joint", "NY", [("NY", 40000), ("NY", 10000)], [5], childcare=5000)
checkeq("18I household", V(_i, "ny_federal_agi", "ny_care_credit"), (50000, 1388))
# same with a 3,000 dependent care FSA on spouse 1: box 1 37,000, AGI 47,000, expenses 5,000 - 3,000 = 2,000,
# p = 0.55 - 0.0000025 x 32,000 = 0.47 -> 940
_i2 = nyh(2026, "joint", "NY", [("NY", 40000), ("NY", 10000)], [5], childcare=5000, dcfsa={"amount": 3000, "spouse": 0})
checkeq("18I household with FSA", V(_i2, "ny_federal_agi", "ny_care_credit"), (47000, 940))
# no earned income for a non-working spouse (draft 8B.4 [OPEN 6]) -> 0; separate -> 0; 2025 uses IT-216 (I: 600)
checkeq("606(c-2) one earner", V(nyh(2026, "joint", "NY", [("NY", 50000), ("none", 0)], [5], childcare=5000),
                                 "ny_care_credit"), (0,))
checkeq("18I 2025 IT-216", V(nyh(2025, "joint", "NY", [("NY", 40000), ("NY", 10000)], [5], childcare=5000),
                             "ny_care_credit"), (600,))
# high-income reduction: AGI 760,500 -> p 4%, 3,000 x 0.04 = 120 - 20 x 10 = -80 -> 0; AGI 751,999 -> 120 - 20 = 100
check("606(c-2) reduction 751,999", ref.ny_care_2026(2026, "single", D(751999), _k1, D(3000), D(0), (D(900000),)), 100)
check("606(c-2) reduction 760,500", ref.ny_care_2026(2026, "single", D(760500), _k1, D(3000), D(0), (D(900000),)), 0)
check("606(c-2) caps 5+", ref.ny_care_2026(2026, "hoh", D(15000), [{"age": a} for a in (1, 2, 3, 4, 5, 6)], D(20000), D(0),
                                           (D(30000),)), R0(D(9000) * D("0.55")))

# ---------------- research 19 worked checks 1 to 14 ----------------
check("19-1 NYC 38,275 joint", ref.nyc_tax(2025, D(38275), "joint"), 1292)
check("19-2 NYC 64,960 single", ref.nyc_tax(2025, D(64960), "single"), 2393)
check("19-3 NYC 64,960 joint", ref.nyc_tax(2025, D(64960), "joint"), 2308)
check("19-3 NYC 64,960 hoh", ref.nyc_tax(2025, D(64960), "hoh"), 2369)
check("19-4 NYC 100,000 single", ref.nyc_tax(2025, D(100000), "single"), 3751)
check("19-5 NYC household joint 16,000 size 4", ref.nyc_household_credit(2025, "joint", D(16000), 4), 100)
check("19-6 NYC household separate 16,000 size 4", ref.nyc_household_credit(2025, "separate", D(16000), 4), 50)
# 7: MFJ NYC TI 100,000 (salary 116,050, no dependents): 69a 37 + 0.00228 x 78,400 = 215.75 -> 216; 69 = 125;
# 47a = 3,264 + 0.03876 x 10,000 = 3,651.60 -> 3,652; nyc_tax = 3,652 - 341 = 3,311
checkeq("19-7 school credits", V(nyh(2025, "joint", "NYC", [("NY", 116050), ("none", 0)]), "nyc_taxable_income",
                                 "nyc_tax_before_credits", "nyc_school_credit", "nyc_tax"), (100000, 3652, 341, 3311))
check("19-8 NYC EIC rate 16,000", ref.nyc_eic_rate(2025, D(16000)), D("0.23"))
check("19-8 NYC EIC", R0(D(4000) * ref.nyc_eic_rate(2025, D(16000))), 920)
check("19-9 NYC care pct 25,100", ref.nyc_care_pct(2025, D(25100)), D("0.735"))
check("19-10 elimination", ref.nyc_elimination(2025, "joint", D(48000), 2, D(0), D(1200), D(0), D(0)), 804)
check("19-11 Yonkers surcharge", ref.yonkers_surcharge(2025, D(2000), D(330), D(0), D(300)), 229)
check("19-12 Y-203 25,000", ref.y203_line6(2025, D(25000))[2], 120)
check("19-13 Y-203 30,000", ref.y203_line6(2025, D(30000))[2], 145)
check("19-13 Y-203 30,001", ref.y203_line6(2025, D(30001))[2], 150)
check("19-14 Y-203 2,500", ref.y203_line6(2025, D(2500))[2], 0)
# research 16 worked number "Yonkers, wages 25,000 = 120"
check("16 Yonkers 25,000 2026", ref.y203_line6(2026, D(25000))[2], 120)
# Y-203 exclusion edges (draft section 15): 10,000 / 10,001 / 20,000 / 20,001 / 30,000 / 30,001
for _w, _x, _t in ((10000, 3000, 35), (10001, 2000, 40), (20000, 2000, 90), (20001, 1000, 95), (30000, 1000, 145),
                   (30001, 0, 150), (3000, 3000, 0), (3001, 3000, 0)):
    for _y in Y2:
        checkeq("Y-203 %d %d" % (_w, _y), ref.y203_line6(_y, D(_w)), (_w, _x, _t))

# ---------------- New York City Tax Table bands and schedule edges ----------------
# bands [0,18) [18,25) [25,50) [50,100) then 50 wide; midpoint x 3.078% under 12,000 (single)
for _ti, _w in ((0, 0), (17, 0), (18, 1), (24, 1), (25, 1), (49, 1), (50, 2), (99, 2), (100, 4), (149, 4),
                (64999, 2393), (65000, 2394)):
    for _y in Y2:
        check("NYC table single %d %d" % (_ti, _y), ref.nyc_tax(_y, D(_ti), "single"), _w)
check("NYC table separate = single", ref.nyc_tax(2025, D(30000), "separate"), ref.nyc_tax(2025, D(30000), "single"))
# NYC household tables: single 10,000 -> 15, 10,001 -> 10, 12,500 -> 10, 12,501 -> 0; hoh size 3 at 22,500 -> 30
for _f, _w in ((0, 15), (10000, 15), (10001, 10), (12500, 10), (12501, 0)):
    check("NYC hh single %d" % _f, ref.nyc_household_credit(2025, "single", D(_f), 1), _w)
check("NYC hh hoh 22,500 size 3", ref.nyc_household_credit(2025, "hoh", D(22500), 3), 30)
check("NYC hh hoh 22,501", ref.nyc_household_credit(2025, "hoh", D(22501), 3), 0)
check("NYC hh separate size 9", ref.nyc_household_credit(2026, "separate", D(15000), 9), 105 + 2 * 15)
# NYC EIC rate rows: under 5,000 .30; 7,499 -> .30 - round4(2,500 x .00002 = .05) = .25; 42,500 -> .10
for _a, _w in ((4999, "0.30"), (5000, "0.30"), (7499, "0.25"), (7500, "0.25"), (15000, "0.25"), (17499, "0.20"),
               (20000, "0.20"), (22500, "0.15"), (40000, "0.15"), (41000, "0.1300"), (42500, "0.10")):
    check("NYC EIC rate %d" % _a, ref.nyc_eic_rate(2025, D(_a)), D(_w))
# NYC care percentage: 25,000 .750; 25,001 .735; 25,200 .735; 25,201 .705; 29,999 .015; 30,000 .015; 30,001 0
for _a, _w in ((25000, "0.750"), (25001, "0.735"), (25200, "0.735"), (25201, "0.705"), (29999, "0.015"),
               (30000, "0.015"), (30001, "0")):
    check("NYC care pct %d" % _a, ref.nyc_care_pct(2026, D(_a)), D(_w))
# elimination thresholds and threshold + 5,000 (2026 derived, draft 14.5)
check("elim 2026 single 1 dep at threshold", ref.nyc_elimination(2026, "single", D(32339), 1, D(0), D(500), D(0), D(0)), 500)
check("elim 2026 single at +5,000", ref.nyc_elimination(2026, "single", D(37339), 1, D(0), D(500), D(0), D(0)), 0)
check("elim 2026 single at +4,999", ref.nyc_elimination(2026, "single", D(37338), 1, D(0), D(500), D(0), D(0)), R0(D(500) * D("0.0002")))
check("elim 2026 joint 9 deps", ref.nyc_elimination(2026, "joint", D(94340), 9, D(0), D(800), D(0), D(0)), 800)
check("elim investment over 10,000", ref.nyc_elimination(2025, "joint", D(40000), 2, D(10001), D(800), D(0), D(0)), 0)
check("elim no dependents", ref.nyc_elimination(2025, "joint", D(30000), 0, D(0), D(800), D(0), D(0)), 0)
check("elim base after care and EIC", ref.nyc_elimination(2025, "single", D(31503), 1, D(0), D(905), D(100), D(365)), 440)

# ---------------- wage-only households: each home, status and year, low / middle / very high income ----------------
# One New York earner (spouse 2 not working), no dependents. IT-201 line 39 by hand from the official schedules:
# low 30,000 (Tax Table midpoint), middle 120,000 (worksheet 1 / 7 / 12 recapture), high 3,000,000 (band worksheets).
_L39 = {   # (status, year, income): (line 39, line 40)
    ("joint", 2025, 30000): (R0(D(13975) * D("0.04")), 25), ("joint", 2026, 30000): (R0(D(13975) * D("0.039")), 25),
    ("single", 2025, 30000): (R0(600 + D("0.055") * 8125), 0), ("single", 2026, 30000): (R0(586 + D("0.054") * 8125), 0),
    ("hoh", 2025, 30000): (R0(730 + D("0.0525") * 1175), 20), ("hoh", 2026, 30000): (R0(712 + D("0.0515") * 1175), 20),
    ("separate", 2025, 30000): (R0(600 + D("0.055") * 8125), 13), ("separate", 2026, 30000): (R0(586 + D("0.054") * 8125), 13),
    # joint WS1: 1,202 + 5.5% x 76,050 = 5,384.75; + (5,717.25 - 5,384.75) x 0.2470 = 5,466.88
    ("joint", 2025, 120000): (R0(D("5384.75") + D("332.50") * D("0.247")), 0),
    ("joint", 2026, 120000): (R0(D("5280.70") + (D("5613.30") - D("5280.70")) * D("0.247")), 0),
    ("single", 2025, 120000): (6292, 0), ("single", 2026, 120000): (6181, 0),
    ("hoh", 2025, 120000): (R0(5741 + 787 * D("0.247")), 0),
    ("hoh", 2026, 120000): (R0(D("5631.85") + (D("6419.20") - D("5631.85")) * D("0.247")), 0),
    ("separate", 2025, 120000): (6292, 0), ("separate", 2026, 120000): (6181, 0),
    ("joint", 2025, 3000000): (R0(143754 + D("0.0965") * 828600 + 3887 + 60350), 0),
    ("joint", 2026, 3000000): (R0(143430 + D("0.0965") * 828600 + 4211 + 60350), 0),
    ("single", 2025, 3000000): (R0(71413 + D("0.0965") * 1914450 + 2399 + 30172), 0),
    ("single", 2026, 3000000): (R0(71198 + D("0.0965") * 1914450 + 2614 + 30172), 0),
    ("hoh", 2025, 3000000): (R0(107651 + D("0.0965") * 1372350 + 3076 + 45261), 0),
    ("hoh", 2026, 3000000): (R0(107381 + D("0.0965") * 1372350 + 3346 + 45260), 0),
    ("separate", 2025, 3000000): (R0(71413 + D("0.0965") * 1914450 + 2399 + 30172), 0),
    ("separate", 2026, 3000000): (R0(71198 + D("0.0965") * 1914450 + 2614 + 30172), 0),
}
check("wage-only joint low 2025 hand", _L39[("joint", 2025, 30000)][0], 559)
check("wage-only hoh middle 2025 hand", _L39[("hoh", 2025, 120000)][0], 5935)
check("wage-only hoh high 2025 hand", _L39[("hoh", 2025, 3000000)][0], 288420)
# New York City line 47a and school credits (draft 8D, 14.5), same by statute in 2026: (47a, 69 + 69a)
_NYC = {
    ("joint", 30000): (R0(D(13975) * D("0.03078")), 125 + R0(D("0.00171") * 13950)),
    ("single", 30000): (R0(369 + D("0.03762") * 10025), 63 + R0(21 + D("0.00228") * 10000)),
    ("hoh", 30000): (R0(443 + D("0.03762") * 4425), 63 + R0(25 + D("0.00228") * 4400)),
    ("separate", 30000): (R0(369 + D("0.03762") * 10025), 63 + R0(21 + D("0.00228") * 10000)),
    ("joint", 120000): (R0(3264 + D("0.03876") * 13950), 125 + R0(37 + D("0.00228") * 82350)),
    ("single", 120000): (R0(1813 + D("0.03876") * 62000), 63 + R0(21 + D("0.00228") * 100000)),
    ("hoh", 120000): (R0(2176 + D("0.03876") * 48800), 63 + R0(25 + D("0.00228") * 94400)),
    ("separate", 120000): (R0(1813 + D("0.03876") * 62000), 63 + R0(21 + D("0.00228") * 100000)),
    ("joint", 3000000): (R0(3264 + D("0.03876") * 2893950), 0),
    ("single", 3000000): (R0(1813 + D("0.03876") * 2942000), 0),
    ("hoh", 3000000): (R0(2176 + D("0.03876") * 2928800), 0),
    ("separate", 3000000): (R0(1813 + D("0.03876") * 2942000), 0),
}
check("wage-only NYC single low hand", _NYC[("single", 30000)], (746, 63 + 44))
for (_st, _y, _inc), (_l39, _l40) in sorted(_L39.items()):
    _sp = [("NY", _inc)] if _st in ("single", "hoh") else [("NY", _inc), ("none", 0)]
    _ny = _l39 - _l40
    _c47a, _cs = _NYC[(_st, _inc)]
    # the separate spouse with no income files an IT-201 of 0 and, in the city, still gets the fixed school credit
    _b_school = 63 if _st == "separate" else 0
    _sur = R0(_ny * D("0.1675"))
    for _home in ("NY", "NYC", "Yonkers"):
        _r = nyh(_y, _st, _home, _sp)
        _want = [_l39, _l40, _ny, _ny, 0, 0, 0]
        _want += [_c47a - _cs - _b_school, _c47a] if _home == "NYC" else [0, 0]
        _want += [_sur] if _home == "Yonkers" else [0]
        _want += [0, 0, None]
        checkeq("wage-only %s %s %d %d" % (_home, _st, _y, _inc),
                V(_r, "ny_tax_before_credits", "ny_household_credit", "ny_base_tax", "ny_tax", "ny_escc", "ny_eitc",
                  "ny_resident_credit", "nyc_tax", "nyc_tax_before_credits", "yonkers_surcharge", "yonkers_earnings_tax",
                  "nj_total_tax", "ny_income_pct"), _want)
        checkeq("wage-only total %s %s %d %d" % (_home, _st, _y, _inc), _r["values"]["total_tax"],
                _r["values"]["fed_total_tax"] + _r["values"]["payroll_total"] + _want[3] + _want[7] + _want[9])

# Ruling 13 (draft "Orchestrator rulings", IT-201-I 2025 line 69a, research 26 item A): line 69a is 0 when the
# return's federal AGI is above 500,000, even with line 47 at most 500,000; exactly 500,000 still qualifies. Wage-only
# NY job, so federal AGI = salary and line 47 = salary - NY standard deduction (single and separate 8,000, joint
# 16,050, hoh 11,200). Line 69 is 0 (AGI above 250,000); household, care, city EIC and elimination credits are 0.
# Line 47a = round(base + 0.03876 x (line 47 - over)); line 69a = round(base + 0.00228 x (line 47 - T1)) (14.5).
#   single 499,999: line 47 491,999; 47a 1,813 + 0.03876 x 441,999 = 18,944.88 -> 18,945;
#                   69a 21 + 0.00228 x 479,999 = 1,115.40 -> 1,115; nyc_tax 18,945 - 1,115 = 17,830
#   single 500,000: line 47 492,000; 47a 18,944.92 -> 18,945; 69a 21 + 1,094.40 = 1,115.40 -> 1,115; nyc_tax 17,830
#   single 500,001: line 47 492,001; 47a 18,944.96 -> 18,945; 69a 0 (AGI above 500,000); nyc_tax 18,945
#   joint 499,999: line 47 483,949; 47a 3,264 + 0.03876 x 393,949 = 18,533.46 -> 18,533;
#                  69a 37 + 0.00228 x 462,349 = 1,091.16 -> 1,091; nyc_tax 17,442
#   joint 500,000: line 47 483,950; 47a 3,264 + 15,269.502 -> 18,534; 69a 37 + 1,054.158 -> 1,091; nyc_tax 17,443
#   joint 500,001: line 47 483,951; 47a 3,264 + 15,269.54 -> 18,534; 69a 0; nyc_tax 18,534
#   hoh 499,999: line 47 488,799; 47a 2,176 + 0.03876 x 428,799 = 18,796.25 -> 18,796;
#                69a 25 + 0.00228 x 474,399 = 1,106.63 -> 1,107; nyc_tax 17,689
#   hoh 500,000: line 47 488,800; 47a 18,796.29 -> 18,796; 69a 25 + 1,081.632 -> 1,107; nyc_tax 17,689
#   hoh 500,001: line 47 488,801; 47a 18,796.33 -> 18,796; 69a 0; nyc_tax 18,796
# Both years: 2026 city schedules and school credit amounts are the 2025 ones (14.5).
for _y in (2025, 2026):
    for _st, _std, _sal, _w in (("single", 8000, 499999, (1115, 17830)), ("single", 8000, 500000, (1115, 17830)),
                                ("single", 8000, 500001, (0, 18945)),
                                ("joint", 16050, 499999, (1091, 17442)), ("joint", 16050, 500000, (1091, 17443)),
                                ("joint", 16050, 500001, (0, 18534)),
                                ("hoh", 11200, 499999, (1107, 17689)), ("hoh", 11200, 500000, (1107, 17689)),
                                ("hoh", 11200, 500001, (0, 18796))):
        _r = nyh(_y, _st, "NYC", [("NY", _sal)] if _st != "joint" else [("NY", _sal), ("none", 0)])
        checkeq("ruling 13 school %s %d AGI %d" % (_st, _y, _sal),
                V(_r, "fed_agi", "nyc_taxable_income", "nyc_school_credit", "nyc_tax"), (_sal, _sal - _std) + _w)
# Separate: each spouse's own federal AGI. Spouse A NY salary as above (line 47 = salary - 8,000, same numbers as
# single); spouse B NY salary 30,000, so the combined AGI is above 500,000 in every row, yet A's 69a follows A's own.
for _sal, _w in ((499999, (1115, 17830)), (500000, (1115, 17830)), (500001, (0, 18945))):
    _r = nyh(2025, "separate", "NYC", [("NY", _sal), ("NY", 30000)])
    checkeq("ruling 13 school separate A AGI %d" % _sal,
            tuple(rv(_r, 0)[k] for k in ("fed_agi", "nyc_taxable_income", "nyc_school_credit", "nyc_tax")),
            (_sal, _sal - 8000) + _w)
# Control, federal AGI under 500,000 (unchanged by ruling 13): single 400,000, line 47 392,000;
# 47a 1,813 + 0.03876 x 342,000 = 15,068.92 -> 15,069; 69a 21 + 0.00228 x 380,000 = 887.40 -> 887; nyc_tax 14,182
checkeq("ruling 13 control single AGI 400,000", V(nyh(2025, "single", "NYC", [("NY", 400000)]), "fed_agi",
                                                  "nyc_taxable_income", "nyc_school_credit", "nyc_tax"),
        (400000, 392000, 887, 14182))

# ---------------- New York resident tax table, rate schedule and recapture boundaries (single, NYS home) ----------------
for _y, _sal, _w in ((2025, 72999, R0(600 + D("0.055") * 51075)), (2025, 73000, R0(600 + D("0.055") * 51100)),
                     (2026, 72999, R0(586 + D("0.054") * 51075)), (2026, 73000, R0(586 + D("0.054") * 51100)),
                     (2025, 107650, R0(4271 + D("0.06") * 19000)), (2025, 107651, R0(4271 + D("0.06") * 19001)),
                     (2025, 157649, R0(D("0.06") * 149649)), (2025, 157650, R0(D("0.06") * 149650)),
                     (2026, 157650, R0(D("0.059") * 149650))):
    checkeq("NY res boundary %d %d" % (_y, _sal), V(nyh(_y, "single", "NY", [("NY", _sal)]), "ny_tax_before_credits"), (_w,))

# ---------------- Empire State child credit by age group and year (draft 8B.1) ----------------
# NYS home joint, AGI 50,000, dependents 0, 3, 4, 16, 17: two "under 4" (2,000) and two aged 4 to 16 (2 x 330 / 500)
for _y, _w in ((2025, 2660), (2026, 3000)):
    checkeq("ESCC ages %d" % _y, V(nyh(_y, "joint", "NY", [("NY", 50000), ("none", 0)], [0, 3, 4, 16, 17]), "ny_escc"), (_w,))
# one child aged 4 in 2025: line 4 = 330 before the phase-out (draft section 13 fixed vector)
checkeq("ESCC one child 4 2025", V(nyh(2025, "single", "NY", [("NY", 40000)], [4]), "ny_escc"), (330,))
checkeq("ESCC NJ home 0", V(nyh(2025, "single", "NJ", [("NY", 40000)], [4]), "ny_escc"), (0,))
for _st, _f, _w in (("single", 75999, 1000), ("single", 76000, 1000 - 17), ("single", 77000, 1000 - 33),
                    ("hoh", 76999, 1000 - 17), ("joint", 110999, 1000), ("joint", 111000, 1000 - 17),
                    ("separate", 55999, 1000), ("separate", 56000, 1000 - 17), ("single", 135000, 10)):
    check("ESCC threshold %s %d" % (_st, _f), ref.escc(2025, _st, D(_f), [{"age": 2}])[0], _w)
check("ESCC floor 0", ref.escc(2026, "single", D(200000), [{"age": 10}])[0], 0)

# ---------------- resident credit IT-112-R: cap, proration, no NJ wages (draft 8C) ----------------
# proration: single NYS home, NJ job 100,000 with health premiums 10,000: federal wages 90,000, NJ wages 100,000.
# NJ-1040NR: 99,000 -> 4,182 x 1.0000. IT-201: TI 82,000 -> 4,271 + 6% x 1,350 = 4,352. Line 24 = round(4,182 x
# 90,000 / 100,000) = 3,764; line 27 = 4,352; credit 3,764; ny_tax 588.
_p = nyh(2025, "single", "NY", [("NJ", 100000, {"healthPremiums": 10000})])
checkeq("IT-112-R proration", V(_p, "nj_total_tax", "ny_income_taxed_by_nj", "ny_tax_before_credits", "ny_resident_credit",
                                "ny_tax"), (4182, 90000, 4352, 3764, 588))
check("IT-112-R line 24", _p["detail"]["it112r"]["l24"], 3764)
# cap: NY itemized 60,000 wipes out New York tax: line 27 = 0, credit 0; NJ tax 59,000 row midpoint 59,025 x .05525
# - 1,492.50 = 1,768.63 -> 1,769
_q = nyh(2025, "single", "NY", [("NJ", 60000)], propertyTax=40000, mortgageInterest=20000)
checkeq("IT-112-R cap", V(_q, "ny_deduction", "ny_taxable_income", "ny_tax_before_credits", "nj_total_tax",
                          "ny_resident_credit", "ny_tax"), (60000, 0, 0, 1769, 0, 0))
# no New Jersey wages: no NJ-1040NR, every nj_ amount 0, resident credit 0 (draft invariant 3)
_nn = nyh(2025, "joint", "NYC", [("NY", 80000), ("NY", 30000)], [6], interest=900)
checkeq("no NJ wages", V(_nn, "nj_gross_income", "nj_total_tax", "nj_nr_source_income", "nj_nr_income_pct",
                         "ny_resident_credit", "ny_income_taxed_by_nj", "nj_exemptions"), (0, 0, 0, None, 0, 0, 0))

# ---------------- NJ-1040NR (draft 9B; research 20 worked example) ----------------
_nr = nyh(2025, "joint", "NY", [("NJ", 120000, {"k401": 10000, "healthPremiums": 3000, "healthFsa": 1000, "hsa": 2000}),
                                ("NY", 60000, {"k401": 5000})], [5, 9], childcare=5000,
          dcfsa={"amount": 5000, "spouse": 0}, interest=1200, ordDividends=800, ltGains=3000)
checkeq("20 joint NJ-1040NR", V(_nr, "nj_gross_income", "nj_nr_source_income", "nj_exemptions", "nj_taxable_income",
                                "nj_tax_before_credits", "nj_nr_income_pct", "nj_total_tax"),
        (170000, 110000, 5000, 165000, 6468, 0.6471, 4185))
for _y in Y2:
    checkeq("20 single below 100,000 %d" % _y, V(nyh(_y, "single", "NY", [("NJ", 60000)], interest=500),
                                                 "nj_gross_income", "nj_taxable_income", "nj_tax_before_credits",
                                                 "nj_nr_income_pct", "nj_total_tax"), (60500, 59500, 1796, 0.9917, 1781))
    checkeq("20 threshold hoh 18,000 %d" % _y, V(nyh(_y, "hoh", "NY", [("NJ", 18000)], [7]), "nj_gross_income",
                                                 "nj_taxable_income", "nj_tax_before_credits", "nj_total_tax",
                                                 "nj_nr_income_pct"), (18000, 0, 0, 0, 1.0))
    # single 18,000 is above the 10,000 threshold: 17,000 row midpoint 17,025 x 1.4% = 238.35 -> 238
    checkeq("20 threshold single 18,000 %d" % _y, V(nyh(_y, "single", "NY", [("NJ", 18000)]), "nj_total_tax"), (238,))
    checkeq("NJ-1040NR 20,000 / 20,001 joint %d" % _y,
            (V(nyh(_y, "joint", "NY", [("NJ", 20000), ("none", 0)]), "nj_total_tax"),
             V(nyh(_y, "joint", "NY", [("NJ", 20001), ("none", 0)]), "nj_total_tax")),
            ((0,), (R0(D(18025) * D("0.014")),)))
check("20 booklet row 39,875 joint", ref.nj_tax(D(39875), "joint", 2025), 628)
# separate at a NY home: NJ-1040NR status 3 on the New Jersey worker's return only
# A: NY 80,000 -> TI 72,000 -> 600 + 5.5% x 58,100 = 3,795.50 -> 3,796. B: NJ 40,000 -> IT-201 TI 32,000, row midpoint
# 32,025: 600 + 5.5% x 18,125 = 1,596.88 -> 1,597; NJ-1040NR 39,000 row midpoint 39,025 x 3.5% - 682.50 = 683.38 -> 683;
# credit min(683, 1,597) = 683; B ny_tax 914.  2026: A 586 + 5.4% x 58,100 = 3,723; B 1,565 - 683 = 882.
for _y, _a_ny, _b_ny in ((2025, 3796, 914), (2026, 3723, 882)):
    _s = nyh(_y, "separate", "NY", [("NY", 80000), ("NJ", 40000)])
    checkeq("separate NY home %d" % _y,
            (rv(_s, 0)["ny_tax"], rv(_s, 1)["ny_tax"], rv(_s, 1)["nj_total_tax"], rv(_s, 1)["ny_resident_credit"],
             rv(_s, 0)["nj_total_tax"], rv(_s, 0)["nj_nr_income_pct"], rv(_s, 1)["nj_nr_income_pct"],
             _s["values"]["ny_tax"], _s["values"]["nj_total_tax"], _s["values"]["nj_nr_income_pct"],
             _s["values"]["ny_income_pct"], _s["detail"]["pairChoice"]["ny"]),
            (_a_ny, _b_ny, 683, 683, 0, None, 1.0, _a_ny + _b_ny, 683, None, None, "standard"))

# ---------------- a New Jersey resident working in Yonkers (draft 8E.2, 8E.3, 9A) ----------------
# single NJ home, NY job in Yonkers, 20,000. IT-203 single: TI 12,000, row midpoint 12,025: 484 + 5.25% x 325 = 501.06
# -> 501 (2026: 473 + 5.15% x 325 = 489.74 -> 490); household credit 45; ny_tax 456 / 445. Y-203: 20,000 - 2,000 =
# 18,000 x 0.5% = 90. Cap: (501 - 45) x 16.75% = 76.38 -> 76 (2026: 445 x 16.75% = 74.54 -> 75): the cap binds.
# NJ-1040 single: 19,000 row midpoint 19,025 x 1.4% = 266.35 -> 266; one Schedule NJ-COJ (all New York pay is
# Yonkers pay): line 1 20,000, box 9a 456 + 76; credit 266; NJ tax 0.
for _y, _ny, _yk in ((2025, 456, 76), (2026, 445, 75)):
    _t = nyh(_y, "single", "NJ", [("NY", 20000, {"workInYonkers": True})])
    checkeq("NJ home Yonkers cap %d" % _y, V(_t, "ny_tax", "yonkers_wages_a", "yonkers_earnings_tax", "yonkers_tax",
                                             "nj_tax_before_credits", "nj_coj_credit", "nj_total_tax", "yonkers_withheld",
                                             "yonkers_balance"), (_ny, 20000, _yk, _yk, 266, 266, 0, _yk, 0))
    check("NJ home Yonkers cap warning %d" % _y,
          "Yonkers earnings tax reduced to $%d, the most a Yonkers resident would pay." % _yk in _t["warnings"], True)
    check("Yonkers provisional warning %d" % _y,
          "Yonkers 2026 tax is provisional: 2026 forms not yet published." in _t["warnings"], _y == 2026)
# cap 0 from refundable credits: single NJ home Yonkers job 10,000 (2025): IT-203 TI 2,000 -> 81; household 45;
# federal EIC 649 -> IT-215 195 - min(81, 45) = 150; resident basis m = 36 - 150 < 0 -> cap 0; line 6 = 35.
_t0 = nyh(2025, "single", "NJ", [("NY", 10000, {"workInYonkers": True})])
checkeq("NJ home Yonkers cap 0", V(_t0, "fed_eitc", "ny_tax", "yonkers_earnings_tax"), (649, 0, 0))
check("NJ home Yonkers cap 0 detail", _t0["detail"]["yonkers"]["y203"]["sum"], 35)
# two NJ-COJ schedules: joint NJ home, spouse 1 Yonkers job 50,000, spouse 2 New York City job 50,000. IT-203 joint:
# AGI 100,000, TI 83,950, schedule 1,202 + 5.5% x 56,050 = 4,284.75 -> 4,285; pct 1.0000; ny_tax 4,285. Y-203 250.
# NJ-1040: line 29 100,000, exemptions 2,000, line 39 98,000, table midpoint 98,025 joint: 2,775 + ... cumulative:
# 280 + 525 + 490 + 350 + 18,025 x 5.525% = 2,640.88 -> 2,641. L1 = 100,000, L1Y = 50,000, TY = round(4,285 x 0.5) =
# 2,143; Schedule 1 box 9a 2,143 + 250 = 2,393, line 8 = 2,641 x 0.5 = 1,320.50 -> 1,321; Schedule 2 box 9a 2,143,
# line 8 1,321; credit min(2,641, 1,321 + 1,321) = 2,641; NJ tax 0.
_two = nyh(2025, "joint", "NJ", [("NY", 50000, {"workInYonkers": True}), ("NY", 50000)])
checkeq("NJ-COJ two schedules", V(_two, "ny_tax", "yonkers_earnings_tax", "nj_tax_before_credits", "nj_coj_credit",
                                  "nj_total_tax", "nj_income_taxed_by_ny", "yonkers_wages_a", "yonkers_wages_b"),
        (4285, 250, 2641, 2641, 0, 100000, 50000, 0))
checkeq("NJ-COJ two schedules box 9a", [x["box9a"] for x in _two["detail"]["nj_coj_schedules"]], [2393, 2143])
# Yonkers home: workInYonkers has no effect and no warning; NYS / NYC homes with a Yonkers job owe Y-203 (cap = own
# surcharge basis): single NYS home, Yonkers job 60,000: IT-201 TI 52,000 row midpoint 52,025: 600 + 5.5% x 38,125
# = 2,696.88 -> 2,697; cap 2,697 x 16.75% = 451.75 -> 452; Y-203 60,000 x 0.5% = 300.
_yh = nyh(2025, "single", "Yonkers", [("NY", 60000, {"workInYonkers": True})])
checkeq("Yonkers home Yonkers job", (V(_yh, "yonkers_earnings_tax", "yonkers_wages_a", "yonkers_surcharge"), _yh["warnings"]),
        ((0, 0, R0(2697 * D("0.1675"))), []))
for _home in ("NY", "NYC"):
    checkeq("%s home Yonkers job" % _home, V(nyh(2025, "single", _home, [("NY", 60000, {"workInYonkers": True})]),
                                             "ny_tax_before_credits", "yonkers_earnings_tax", "yonkers_wages_a"), (2697, 300, 60000))
# Yonkers surcharge floored at 0 when refundable credits exceed line 46 [OPEN 8]: hoh Yonkers home, 20,000, three
# children 1, 2, 3: ESCC 3,000 > tax
checkeq("Yonkers surcharge floor", V(nyh(2025, "hoh", "Yonkers", [("NY", 20000)], [1, 2, 3]), "yonkers_surcharge"), (0,))
# IT-112-R lowers the Yonkers surcharge through line 46: Yonkers home single, NJ job 100,000 (as 18G): line 46 770
checkeq("Yonkers surcharge after IT-112-R", V(nyh(2025, "single", "Yonkers", [("NJ", 100000)]), "ny_base_tax",
                                              "yonkers_surcharge"), (770, R0(770 * D("0.1675"))))

# ---------------- New York City 2026 care credit young-child share (draft 8D line 64 city part) ----------------
# joint NYC 2026, earners 20,000 and 8,000, children 2 and 8, childcare 4,000: state credit 4,000 x (0.55 - 0.0000025
# x 13,000) = 2,070; city: L4 = 1 / 2 = 0.5000, pct at 28,000 = 0.735 - 0.030 x 14 = 0.315: 2,070 x 0.5 x 0.315 =
# 326.03 -> 326
checkeq("NYC care 2026", V(nyh(2026, "joint", "NYC", [("NY", 20000), ("NY", 8000)], [2, 8], childcare=4000),
                           "ny_care_credit", "nyc_care_credit"), (2070, 326))

# ---------------- federal state and local tax deduction with a New York home (draft section 6) ----------------
# joint, one NY earner 300,000, property tax 10,000, mortgage 30,000, withholding entered: ny 15,000, nyc 9,000, nj 0,
# yonkers 0. Line 5a = 15,000 + 9,000 + 31.20 + 354.53 = 24,385.73 -> 24,386; + 10,000 = 34,386 (below the cap).
# Every jurisdiction entered: federal values are the same for every home (draft invariant 6).
_salt = {}
HOMES_ = ("NJ", "NY", "NYC", "Yonkers")
for _home in HOMES_:
    _salt[_home] = nyh(2025, "joint", _home, [("NY", 300000, {"withheld": {"ny": 15000, "nyc": 9000, "nj": 0,
                                                                            "yonkers": 0}}), ("none", 0)],
                       propertyTax=10000, mortgageInterest=30000)
    check("SALT 5a %s" % _home, _salt[_home]["values"]["fed_salt_deduction"], 34386)
checkeq("SALT federal independence", [{k: v for k, v in _salt[h]["values"].items() if k.startswith("fed_")} for h in HOMES_[1:]],
        [{k: v for k, v in _salt["NJ"]["values"].items() if k.startswith("fed_")}] * 3)
checkeq("SALT NYC balances", V(_salt["NYC"], "nyc_withheld", "nyc_balance", "nj_withheld", "nj_balance"),
        (9000, _salt["NYC"]["values"]["nyc_tax"] - 9000, 0, 0))
check("SALT NJ home NYC refund warning",
      "New York City tax withheld, but the household does not live in New York City; it is all refunded." in _salt["NJ"]["warnings"], True)

# ---------------- input handling: unknown home, Yonkers flag, refunded withholding warnings (draft section 3) ----------------
_u = nyh(2025, "joint", "nyc", [("NY", 50000), ("none", 0)])
# ruling 6: warnings compare as a sorted list (order is not part of the contract)
checkeq("unknown home", (_u["home"], sorted(_u["warnings"])), ("NJ", ['Unknown home "nyc"; New Jersey used.']))
checkeq("unknown home values = NJ", _u["values"], nyh(2025, "joint", "NJ", [("NY", 50000), ("none", 0)])["values"])
checkeq("home missing = NJ", nyh(2026, "hoh", None, [("NJ", 70000)], [3])["values"],
        nyh(2026, "hoh", "NJ", [("NJ", 70000)], [3])["values"])
checkeq("home null = NJ, no warning", fs(2025, "single", [("NY", 1)], home=None)["warnings"], [])
_yw = nyh(2025, "joint", "NY", [("NJ", 50000, {"workInYonkers": True}), ("NY", 10000, {"workInYonkers": "true"})])
checkeq("Yonkers flag outside NY", (_yw["warnings"], V(_yw, "yonkers_earnings_tax", "yonkers_wages_a", "yonkers_wages_b")),
        (["Spouse 1 has a Yonkers job marked but does not work in New York; ignored."], (0, 0, 0)))
_ww = nyh(2025, "single", "NY", [("NY", 50000, {"withheld": {"yonkers": 100, "nj": 50, "nyc": 0}})])
checkeq("refund warnings", sorted(_ww["warnings"]),
        sorted(["Yonkers tax withheld, but nobody on this return owes Yonkers tax; it is all refunded.",
         "New Jersey tax withheld, but nobody on this return works in New Jersey; it is all refunded."]))
checkeq("refunded balances", V(_ww, "yonkers_withheld", "yonkers_balance", "nj_withheld", "nj_balance", "nyc_withheld"),
        (100, -100, 50, -50, 0))
_sw = nyh(2025, "separate", "NYC", [("NY", 50000), ("NY", 30000)], [2], childcare=1000)
check("separate warning NY home",
      "Filing separately while living together: no earned income credit and no child and dependent care credit." in _sw["warnings"], True)
check("NYC provisional warning 2026",
      "New York City 2026 tax is provisional: 2026 forms not yet published." in nyh(2026, "single", "NYC", [("NY", 1000)])["warnings"], True)
# Ruling Next year 23: the provisional warnings name the tax year computed (spec 14, 8A; Homes 28)
_NYC27 = "New York City 2027 tax is provisional: 2027 forms not yet published."
_YK27 = "Yonkers 2027 tax is provisional: 2027 forms not yet published."
_NYS27 = "Provisional: NY 2027 forms not yet published; NY 2027 computed from enacted law."
_w = nyh(2027, "joint", "NYC", [("NY", 80000), ("NY", 40000)])["warnings"]
check("NYC provisional warning 2027", _NYC27 in _w, True)
check("NYC provisional warning 2027 names no other year", any("2026" in w for w in _w), False)
check("NYC home 2027: no New York State warning (IT-201)", _NYS27 in _w, False)
_w = nyh(2027, "single", "Yonkers", [("NY", 60000)])["warnings"]
check("Yonkers provisional warning 2027", _YK27 in _w, True)
check("Yonkers provisional warning 2027 once", _w.count(_YK27), 1)
check("Yonkers home 2027: no city warning", _NYC27 in _w, False)
check("Yonkers home 2027: no New York State warning (IT-201)", _NYS27 in _w, False)
_w = nyh(2027, "joint", "NJ", [("NY", 90000), ("NJ", 50000)])["warnings"]
check("New York State provisional warning 2027 (NJ home, IT-203)", _NYS27 in _w, True)
check("New York State provisional warning 2027 once", _w.count(_NYS27), 1)
_w = nyh(2027, "separate", "NJ", [("NY", 90000), ("NY", 50000)])["warnings"]
check("New York State provisional warning 2027 separate: once per household", _w.count(_NYS27), 1)
check("NJ home 2027, nobody works in NY: no New York State warning",
      _NYS27 in nyh(2027, "joint", "NJ", [("NJ", 90000), ("NJ", 50000)])["warnings"], False)
check("New York State provisional warning 2026 (NJ home, IT-203)",
      "Provisional: NY 2026 forms not yet published; NY 2026 computed from enacted law." in
      nyh(2026, "single", "NJ", [("NY", 50000)])["warnings"], True)
check("No New York State provisional warning 2025",
      any("Provisional: NY" in w for w in nyh(2025, "single", "NJ", [("NY", 50000)])["warnings"]), False)


# ---------------- draft invariants on seeded households (reference against itself) ----------------
def _ny_rand(rng, y, home, status):
    def person():
        ws = rng.choice(["NY", "NY", "NJ", "none"])
        sal = rng.choice([0, 9000, 30000, 61000, 95000, 140000, 260000, 700000]) + rng.randint(0, 999)
        p = {"k401": rng.choice([0, 0, 3000, 12000]), "healthPremiums": rng.choice([0, 0, 2400]),
             "workInYonkers": rng.random() < 0.3}
        return (ws, sal, p)
    sps = [person()] if status in ("single", "hoh") else [person(), person()]
    deps = [rng.randint(0, 20) for _ in range(rng.choice([0, 0, 1, 2, 3]))]
    kw = dict(interest=rng.choice([0, 300, 15000]), childcare=rng.choice([0, 3000, 9000]),
              propertyTax=rng.choice([0, 9000, 30000]), mortgageInterest=rng.choice([0, 20000]),
              donations=rng.choice([0, 2000]))
    return sps, deps, kw


import random as _random
_rng = _random.Random(20261210)
_inv_bad = {}


def _ib(name, ok):
    _inv_bad.setdefault(name, 0)
    if not ok:
        _inv_bad[name] += 1


for _n in range(160):
    _y = Y2[_n % 2]
    _st = ("joint", "single", "hoh", "separate")[_n // 2 % 4]
    _sps, _deps, _kw = _ny_rand(_rng, _y, None, _st)
    _all = {}
    for _home in ("NJ", "NY", "NYC", "Yonkers"):
        _all[_home] = nyh(_y, _st, _home, _sps, _deps, **_kw)
    _ib("2 home NJ = missing", nyh(_y, _st, None, _sps, _deps, **_kw)["values"] == _all["NJ"]["values"])
    for _home, _r in _all.items():
        v = _r["values"]
        rets = [v] if _st != "separate" else [rv(_r, 0), rv(_r, 1)]
        for x in rets:
            if _home != "NJ" and x["nj_nr_income_pct"] is None:
                _ib("3 no NJ return", all(x[k] == 0 for k in x if k.startswith("nj_") and isinstance(x[k], int)
                                          and k not in ("nj_withheld", "nj_balance", "nj_wages_a", "nj_wages_b"))
                    and x["ny_resident_credit"] == 0)
            _ib("4 resident credit bounds", x["ny_resident_credit"] <= max(0, x["nj_total_tax"]) and
                x["ny_resident_credit"] <= x["ny_tax_before_credits"] - x["ny_household_credit"])
            _ib("5 city zeros", _home == "NYC" or all(x[k] == 0 for k in x if k.startswith("nyc_") and
                                                      k not in ("nyc_withheld", "nyc_balance")))
            _ib("5 surcharge zero", _home == "Yonkers" or x["yonkers_surcharge"] == 0)
            _ib("5 earnings zero at Yonkers", _home != "Yonkers" or x["yonkers_earnings_tax"] == 0)
            # ruling 4: Form Y-203 is per person, so the bound is each person's round(0.5% of own Yonkers wages); a
            # joint total may exceed 0.5% of the combined wages by 1 dollar (two halves rounded up)
            _ib("9 earnings tax at most 0.5% per person", x["yonkers_earnings_tax"] <=
                R0(x["yonkers_wages_a"] * D("0.005")) + R0(x["yonkers_wages_b"] * D("0.005")) and
                x["yonkers_earnings_tax"] <= R0((x["yonkers_wages_a"] + x["yonkers_wages_b"]) * D("0.005")) + 1 and
                (x["yonkers_wages_a"] > 3000 or x["yonkers_wages_b"] > 3000 or x["yonkers_earnings_tax"] == 0))
            _ib("10 NJ-1040NR pct", x["nj_nr_income_pct"] is None or 0 <= x["nj_nr_income_pct"] <= 1)
            _ib("13 refundable", x["ny_tax"] >= 0 or x["ny_escc"] + x["ny_care_credit"] + x["ny_eitc"] > x["ny_base_tax"])
            # ruling 5: city tax after the household credit, less the elimination credit, is never below 0 (line 54 -
            # line 70a); nyc_tax itself can be below 0 (school and elimination credits are refundable)
            _ib("13 city part", x["nyc_base_tax"] - x["nyc_elimination_credit"] >= 0)
            if _home != "NJ":
                _ib("15 line 62", x["ny_tax"] + x["nyc_tax"] + x["yonkers_tax"] ==
                    x["ny_base_tax"] + x["nyc_base_tax"] + x["yonkers_surcharge"] + x["yonkers_earnings_tax"]
                    - x["ny_escc"] - x["ny_care_credit"] - x["ny_eitc"] - x["nyc_care_credit"] - x["nyc_school_credit"]
                    - x["nyc_eitc"] - x["nyc_elimination_credit"])
        if _home != "NJ":
            _ib("10 line 29A = NJ-1040 line 29",
                all(x["nj_gross_income"] == 0 or x["nj_gross_income"] == y["nj_gross_income"]
                    for x, y in zip(rets, [_all["NJ"]["values"]] if _st != "separate" else [rv(_all["NJ"], 0), rv(_all["NJ"], 1)])))
        _ib("8 payroll", all(v[k] == _all["NJ"]["values"][k] for k in v if k.endswith(("_a", "_b")) and
                             k.split("_")[0] in ("ss", "medicare", "ny", "nj") and ("sdi" in k or "pfl" in k or "ui" in k or
                                                                                     "tdi" in k or "fli" in k or k.startswith(("ss_", "medicare_")))))
    # 7 same state, different city: with all withholding entered (joint and one-person)
    if _st != "separate":
        _sp2 = [(a, b, dict(c, withheld={"fed": 1000, "ny": 2000, "nj": 0, "nyc": 500, "yonkers": 50})) for a, b, c in _sps]
        _h = {h: nyh(_y, _st, h, _sp2, _deps, **_kw)["values"] for h in ("NY", "NYC", "Yonkers", "NJ")}
        _ib("7 same ny_ values", all({k: x[k] for k in x if k.startswith("ny_")} == {k: _h["NY"][k] for k in _h["NY"] if k.startswith("ny_")}
                                     for x in (_h["NYC"], _h["Yonkers"])))
        _ib("7 same yonkers_ NYS / NYC", {k: _h["NY"][k] for k in _h["NY"] if k.startswith("yonkers_")} ==
            {k: _h["NYC"][k] for k in _h["NYC"] if k.startswith("yonkers_")})
        _ib("6 federal independence", all({k: x[k] for k in x if k.startswith("fed_")} == {k: _h["NJ"][k] for k in _h["NJ"] if k.startswith("fed_")}
                                          for x in _h.values()))
    # 11 joint swap at a NY home
    if _st == "joint":
        _sw2 = nyh(_y, _st, "NYC", list(reversed(_sps)), _deps, **_kw)["values"]
        _o = _all["NYC"]["values"]
        sw = lambda k: k[:-2] + ("_b" if k.endswith("_a") else "_a") if k.endswith(("_a", "_b")) else k
        _ib("11 joint swap", all(_sw2[sw(k)] == _o[k] for k in _o))
for _k, _nbad in sorted(_inv_bad.items()):
    check("draft invariant %s (seeded, %d bad)" % (_k, _nbad), _nbad, 0)


# ---------------- federal and state loop: research 27 rule text L1 to L8 (draft ruling 12, withdraws ruling 3) --------
# Carried values per return (L1): NY, NJ, NYC, Yonkers tax paid, federal care credit, in cents; separate: A then B.
# Pass k (L3): state returns read c(k-1), federal returns read c(k). Stop at the first c(k) equal to an earlier c(j)
# (L4); the cycle is passes j+1..k. A cycle within 1.00 per element reports its lowest total_tax pass, then lowest
# federal tax, then earliest, with no warning (L5); otherwise warn, and separate reruns each fixed pair-choice
# combination from c(0) and reports the cheapest pass of the combinations whose cycle is within a dollar (L6).
_NC = ref.NOT_CONVERGED


def _cents(c):
    return [float(x) for x in c]


def _loop_one(r):
    L = r["detail"]["loop"]
    return [_cents(c) for c in L["carried"]], tuple(L["cycle"]), L["reported"]


def _runs(r):
    """separate: per run (free, then fixed combinations) the cycle and per pass (federal, NY, carried values)."""
    return [(x["fixed"], tuple(x["cycle"]), [(p[0], p[1], _cents(p[2])) for p in x["passes"]])
            for x in r["detail"]["runs"]]


_PICK = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "diff",
                                    "mfs-unsettled-pins.json")))["households"]

# (1) Settles on pass 1: single, NJ home, NJ job, NJ withholding entered (2,500.55), nothing else. c(0) = (0, 2500.55,
# 0, 0, 0) = c(1): j = 0, k = 1, pass 1 reported, no warning.
_r = ref.compute({"year": 2025, "filingStatus": "single", "spouses": [
    {"workState": "NJ", "salary": 80000, "withheld": {"fed": None, "ny": None, "nj": 2500.55}}]})
checkeq("loop L4: settles on pass 1 (c(1) = c(0))", _loop_one(_r)[1:] + (_NC in _r["warnings"],), ((0, 1), 1, False))
checkeq("loop L2: starting values = withholding entered, 0 elsewhere", _loop_one(_r)[0],
        [[0, 2500.55, 0, 0, 0], [0, 2500.55, 0, 0, 0]])

# (2) Research 27 section 1b (#102106), joint, New York City home, 2025: NJ 1,736.58 and Yonkers 111.27 withheld (raw
# cents), care credit 381. Before ruling 13 (draft "Orchestrator rulings"), passes (NY, NJ, NYC, Yonkers, care) were:
#   c(0) (0, 1736.58, 0, 111.27, 0)
#   c(1) (5089, ..., 16955, ..., 381)  total 160,033
#   c(2) (5064, ..., 16942, ..., 381)  total 160,007, federal 88,395
#   c(3) (5063, ..., 16942, ..., 381)  total 160,007, federal 88,396
#   c(4) (5064, ...)  = c(2): cycle passes 3 and 4, equal totals, lower federal at pass 4 -> pass 4 reported.
# Ruling 13: federal AGI 511,570 is above 500,000, so line 69a is 0 (was 37 + 0.00228 x (line 47 - 21,600), about
# 1,060 at line 47 near 470,000). NYC tax rises by that (16,942 -> 18,001 at pass 2), the NY tax step that made
# the cycle no longer repeats, and c(3) = c(2): settled at pass 3 (j = 2, k = 3), no tie to break, no warning.
_inp = {"year": 2025, "spouses": [
    {"workState": "NY", "salary": 42502.12, "k401": 17978.41, "withheld": {"fed": None, "ny": None, "nj": None,
                                                                          "nyc": None, "yonkers": 111.27}},
    {"workState": "NJ", "salary": 486896.08, "withheld": {"fed": 35333.36, "ny": None, "nj": 1736.58}}],
    "dependents": [{"age": 12, "student": True}], "childcare": 1905.29, "ltGains": 150.35, "donations": 18416.21,
    "mortgageInterest": 55007.32, "options": {"ny2026CharityUsesFederalFloor": True}, "hsaCoverage": "self",
    "filingStatus": "joint", "home": "NYC"}
_r = ref.compute(_inp)
_c, _cy, _rep = _loop_one(_r)
checkeq("loop 1b joint NYC: carried values", _c, [[0, 1736.58, 0, 111.27, 0], [5089, 1736.58, 18016, 111.27, 381],
                                                  [5063, 1736.58, 18001, 111.27, 381], [5063, 1736.58, 18001, 111.27, 381]])
checkeq("loop 1b joint NYC: ruling 13 settles at pass 3, no school credit",
        (_cy, _r["detail"]["loop"]["totals"], V(_r, "fed_agi", "nyc_school_credit", "nyc_tax")),
        ((2, 3), None, (511570, 0, 18001)))
checkeq("loop 1b joint NYC: reports pass 3, no warning",
        (_rep, V(_r, "total_tax", "fed_total_tax", "ny_tax"), _NC in _r["warnings"]), (3, (160727, 88057, 5063), False))

# (2b) The same household with spouse 2 deferring 21,804.70 to a 401(k): federal AGI 489,765, so line 69a still
# applies (992 with line 69 = 0 above 250,000). This keeps the cycle-and-tie case 1b used to cover. Passes:
#   c(1) (4596, ..., 15864, ..., 381)  total 150,584, federal 82,074
#   c(2) (4573, ..., 15852, ..., 381)  total 150,558, federal 82,083
#   c(3) (4574, ..., 15852, ..., 381)  total 150,558, federal 82,082
#   c(4) (4573, ...)  = c(2): cycle passes 3 and 4 (j = 2, k = 4), NY tax moves by 1.00 -> within a dollar (L5)
# Equal total_tax 150,558; lower federal tax 82,082 is pass 3 -> report pass 3, no warning. Pass values are the
# reference's own (found by scanning the 401(k) amount), not hand-worked.
_inp = dict(_inp, spouses=[_inp["spouses"][0], dict(_inp["spouses"][1], k401=21804.70)])
_inp1b = _inp
_r = ref.compute(_inp)
_c, _cy, _rep = _loop_one(_r)
checkeq("loop 1b' joint NYC: carried values", _c, [[0, 1736.58, 0, 111.27, 0], [4596, 1736.58, 15864, 111.27, 381],
                                                   [4573, 1736.58, 15852, 111.27, 381], [4574, 1736.58, 15852, 111.27, 381],
                                                   [4573, 1736.58, 15852, 111.27, 381]])
checkeq("loop 1b' joint NYC: cycle 3-4, totals per pass", (_cy, [tuple(t) for t in _r["detail"]["loop"]["totals"]]),
        ((2, 4), [(150584, 82074), (150558, 82083), (150558, 82082), (150558, 82083)]))
checkeq("loop 1b' joint NYC: reports pass 3 (equal total, lower federal), no warning",
        (_rep, V(_r, "total_tax", "fed_total_tax", "ny_tax", "fed_agi", "nyc_school_credit"), _NC in _r["warnings"]),
        (3, (150558, 82082, 4574, 489765, 992), False))

# (3) Research 27 section 1a (#95805), separate, New York State home, 2025: spouse B itemizes, choices stay itemize /
# itemize; B's NY tax 11,699 (pass 1), 11,693, 11,694, 11,693 = c(2) at pass 4: cycle passes 3-4 within a dollar.
# Household (total_tax, federal) per pass: (60138, 34571), (60133, 34572), (60134, 34572), (60133, 34572). Pass 3
# carries NY tax 11,694 and totals 60,134; pass 4 totals 60,133 -> pass 4 reported, B's NY tax 11,693. No warning.
# Before: warning, total 60,133 (same value).
_inp = {"year": 2025, "spouses": [{"workState": "none", "salary": 0},
                                  {"workState": "NY", "salary": 241513.11, "healthPremiums": 5633.81, "hsa": 8530.29,
                                   "age55": True}],
        "dcfsa": {"amount": 7500, "spouse": 1},
        "dependents": [{"age": 7, "student": False, "claimedBy": 0}, {"age": 23, "student": False, "claimedBy": 0},
                       {"age": 12, "student": False}, {"age": 4, "student": True, "claimedBy": 0}],
        "ordDividends": 1.17, "qualDividends": 0.86, "stGains": 72.48, "ltGains": 1.61, "propertyTax": 14873.1,
        "mortgageInterest": 56587.07, "hsaCoverage": "family", "filingStatus": "separate", "home": "NY"}
_r = ref.compute(_inp)
_ru = _runs(_r)
checkeq("loop 1a separate NY: one free run, cycle 3-4, choices itemize / itemize",
        (len(_ru), _ru[0][1], [(p[0], p[1], p[2][5]) for p in _ru[0][2]]),
        (1, (2, 4), [("itemize", "itemize", 11699), ("itemize", "itemize", 11693), ("itemize", "itemize", 11694),
                     ("itemize", "itemize", 11693)]))
checkeq("loop 1a separate NY: totals per pass", [tuple(t) for t in _r["detail"]["runs"][0]["totals"]],
        [(60138, 34571), (60133, 34572), (60134, 34572), (60133, 34572)])
checkeq("loop 1a separate NY: total, B's NY tax, no warning",
        (V(_r, "total_tax", "fed_total_tax"), rv(_r, 1)["ny_tax"], _NC in _r["warnings"]), ((60133, 34572), 11693, False))

# (4) Research 27 section 1c (#128385), separate, Yonkers home, 2025: no fixed point with itemize / itemize (NY tax
# cliff at NY taxable income 215,400). Free run, A's (NY, NJ withheld 658.34, NYC, Yonkers): pass 1 (13463, 2255),
# 2 (12924, 2165), 3 (13445, 2252), 4 = pass 2 -> cycle 3-4, NY tax spread 521 -> L6. Fixed combinations:
#   standard / standard: (13597, 2277) twice -> settles at pass 2      qualifies
#   standard / itemize : same 2-cycle as the free run                    does not qualify
#   itemize  / standard: (13597, 2277) twice -> settles at pass 2      qualifies
#   itemize  / itemize : same 2-cycle                                    does not qualify
# Cheapest qualifying pass: federal itemize with NY standard, total 64,804 (engine before 64,270, reference before
# 64,076, both inconsistent passes of the cycle). Warning once.
_inp = {"year": 2025, "spouses": [
    {"workState": "NY", "salary": 233499.31, "healthPremiums": 3876.1, "withheld": {"fed": 2979.26, "ny": None,
                                                                                    "nj": 658.34}},
    {"workState": "none", "salary": 0}],
    "dependents": [{"age": 3, "student": False, "claimedBy": 0}, {"age": 16, "student": False, "claimedBy": -1},
                   {"age": 12, "student": False, "claimedBy": None}, {"age": 4, "student": False, "claimedBy": -1}],
    "childcare": 5956.75, "interest": 1.08, "ordDividends": 1.26, "qualDividends": 1.13, "donations": 18.87,
    "mortgageInterest": 27949.96, "filingStatus": "separate",
    "allocation": {"investmentShareA": True, "propertyTaxShareA": 0.25, "mortgageShareA": True, "childcareSpouse": 1},
    "home": "Yonkers"}
_r = ref.compute(_inp)
_ru = _runs(_r)
checkeq("loop 1c Yonkers: runs and cycles", [(f, cy) for f, cy, _ in _ru],
        [(None, (2, 4)), (("standard", "standard"), (1, 2)), (("standard", "itemize"), (2, 4)),
         (("itemize", "standard"), (1, 2)), (("itemize", "itemize"), (2, 4))])
checkeq("loop 1c Yonkers: free run A's NY and Yonkers tax per pass", [(p[2][0], p[2][3]) for p in _ru[0][2]],
        [(13463, 2255), (12924, 2165), (13445, 2252), (12924, 2165)])
checkeq("loop 1c Yonkers: reports federal itemize / NY standard, 64,804, warned once",
        (_r["detail"]["combination"], _r["detail"]["pairChoice"], _r["values"]["total_tax"], _r["warnings"].count(_NC),
         rv(_r, 0)["ny_tax"], rv(_r, 0)["yonkers_tax"]),
        (("itemize", "standard"), {"federal": "itemize", "ny": "standard"}, 64804, 1, 13597, 2277))

# (5) Research 27 section 1d (#186637), separate, NY home, 2026: both pair choices flip. Free run (A's NY tax, B's):
# 1 itemize / standard (13484, 62097), 2 standard / itemize (12709, 62460), 3 = pass 1 -> cycle 2-3, spread 775 -> L6.
#   standard / standard: settles pass 2 at (13484, 62097)
#   standard / itemize : (13219, 62592), (13204, 62460), same -> settles pass 3
#   itemize  / standard: settles pass 2 at (13484, 62097)                -> total 461,533, the lowest
#   itemize  / itemize : settles pass 3 at (13204, 62460)
# Before: engine 461,618 (standard / itemize), reference 461,683 (itemize / itemize). Warning once.
_inp = {"year": 2026, "spouses": [{"workState": "NY", "salary": 227498.05}, {"workState": "NY", "salary": 914523.07}],
        "propertyTax": 9143.12, "mortgageInterest": 15098.99, "options": {"ny2026CharityUsesFederalFloor": True},
        "allocation": {"propertyTaxShareA": 0.1538415989387989, "mortgageShareA": 1}, "filingStatus": "separate",
        "home": "NY"}
_r = ref.compute(_inp)
_ru = _runs(_r)
checkeq("loop 1d both choices flip: free run choices and NY taxes",
        [(p[0], p[1], p[2][0], p[2][5]) for p in _ru[0][2]],
        [("itemize", "standard", 13484, 62097), ("standard", "itemize", 12709, 62460),
         ("itemize", "standard", 13484, 62097)])
checkeq("loop 1d: cycles per run", [(f, cy) for f, cy, _ in _ru],
        [(None, (1, 3)), (("standard", "standard"), (1, 2)), (("standard", "itemize"), (2, 3)),
         (("itemize", "standard"), (1, 2)), (("itemize", "itemize"), (2, 3))])
checkeq("loop 1d: household total_tax at each qualifying combination's fixed point",
        [int(x["totals"][-1][0]) for x in _r["detail"]["runs"][1:]], [461535, 461618, 461533, 461683])
checkeq("loop 1d: reports federal itemize / NY standard, 461,533, warned once",
        (_r["detail"]["combination"], _r["values"]["total_tax"], _r["warnings"].count(_NC)),
        (("itemize", "standard"), 461533, 1))

# (6) Three-pass cycle (#186665, mfs-unsettled-nyc-pin, separate, NYC home, 2026). Free run (A NY, A NYC, B NY, B NYC):
#   1 itemize / standard (34548, 19423, 58294, 32860)
#   2 itemize / itemize  (35004, 19681, 57837, 32602)
#   3 itemize / itemize  (35003, 19681, 57838, 32602)
#   4 itemize / standard = pass 1 -> cycle passes 2, 3, 4 (j = 1, k = 4), spread 456 -> L6.
# Combinations: */standard settle at pass 2 on pass 1's values; */itemize settle at pass 4 (35003, 19681, 57839,
# 32602). Cheapest: federal itemize / NY standard, total 613,170. Warning once.
_inp = {"year": 2026, "spouses": [{"workState": "NY", "salary": 512341.66}, {"workState": "NY", "salary": 859002.54}],
        "propertyTax": 3973.59, "mortgageInterest": 33591.5, "options": {"ny2026CharityUsesFederalFloor": True},
        "allocation": {"propertyTaxShareA": 0.7159979640902832, "mortgageShareA": 0}, "filingStatus": "separate",
        "home": "NYC"}
_r = ref.compute(_inp)
_ru = _runs(_r)
checkeq("loop three-pass cycle: free run", (_ru[0][1], [(p[0], p[1], p[2][0], p[2][2], p[2][5], p[2][7])
                                                         for p in _ru[0][2]]),
        ((1, 4), [("itemize", "standard", 34548, 19423, 58294, 32860), ("itemize", "itemize", 35004, 19681, 57837, 32602),
                  ("itemize", "itemize", 35003, 19681, 57838, 32602), ("itemize", "standard", 34548, 19423, 58294, 32860)]))
checkeq("loop three-pass cycle: reports itemize / standard, 613,170, warned once",
        (_r["detail"]["combination"], _r["values"]["total_tax"], _r["warnings"].count(_NC)),
        (("itemize", "standard"), 613170, 1))

# (7) Corrected from ruling 3 (withdrawn by ruling 12). These four households used to pin "freeze pass 60's choices,
# report the last pass run" (pass 62). Under L1 to L8 the free run (A's, B's NY tax; federal / NY choice) is:
#   NY home 2025:  1 std/std (56429, 31331); 2 std/itemize (56953, 30806); 3 = pass 1 -> cycle 2-3, spread 524 -> L6.
#   NYC home 2026: 1 itemize/std (34548, 58294); 2 itemize/itemize (35003, 57838); 3 = pass 1 -> L6.
#   Yonkers 2026:  1 std/std (56931, 3934); 2 std/itemize (57283, 3581); 3 = pass 1 -> L6.
#   NJ home 2026:  1 std/std (47597, 48257); 2 std/itemize (47550, 48303); 3 = pass 1 -> L6.
# In each, the */standard combinations settle at pass 2 on pass 1's values and the */itemize ones settle at pass 4 (the
# old frozen fixed point, within a cent of it). Reported: the cheapest qualifying pass. NY 2025: standard / standard
# 530,963 (old 530,964, NY itemize). NYC 2026: itemize / standard 613,170 (old 613,171). Yonkers and NJ: standard /
# standard ties standard / itemize on total_tax and federal tax (549,645; 584,550), so the earlier combination wins.
# Values per return (ny_tax, ny_deduction, fed_total_tax, nj_total_tax, nyc_tax, yonkers_tax).
_R12 = [
    ({"year": 2025, "filingStatus": "separate", "home": "NY", "spouses": [{"workState": "NY", "salary": 831781},
      {"workState": "NY", "salary": 465390}], "propertyTax": 14634, "mortgageInterest": 10679,
      "allocation": {"propertyTaxShareA": 0.07, "mortgageShareA": 0}},
     ("standard", "standard"), [(56429, 8000, 270324, 0, 0, 0), (31331, 8000, 131462, 0, 0, 0)], 530963),
    ({"year": 2026, "filingStatus": "separate", "home": "NYC", "spouses": [{"workState": "NY", "salary": 512342},
      {"workState": "NY", "salary": 859003}], "propertyTax": 3974, "mortgageInterest": 33592,
      "allocation": {"propertyTaxShareA": 0.72, "mortgageShareA": 0}},
     ("itemize", "standard"), [(34548, 8000, 152385, 0, 19423, 0), (58294, 8000, 272011, 0, 32860, 0)], 613170),
    ({"year": 2026, "filingStatus": "separate", "home": "Yonkers", "spouses": [{"workState": "NY", "salary": 839106},
      {"workState": "NJ", "salary": 477596}], "propertyTax": 12170, "mortgageInterest": 16507,
      "allocation": {"propertyTaxShareA": 0.63, "mortgageShareA": 0}},
     ("standard", "standard"), [(56931, 8000, 272021, 0, 0, 9536), (3934, 8000, 135009, 28233, 0, 659)], 549645),
    ({"year": 2026, "filingStatus": "separate", "home": "NJ", "spouses": [{"workState": "NY", "salary": 702845},
      {"workState": "NY", "salary": 712483}], "propertyTax": 24590, "mortgageInterest": 16412,
      "allocation": {"propertyTaxShareA": 0.23, "mortgageShareA": 1}},
     ("standard", "standard"), [(47597, 8000, 220379, 0, 0, 0), (48257, 8000, 224031, 0, 0, 0)], 584550),
]
for _inp, _choice, _want, _tot in _R12:
    _nm = "loop L6 (was ruling 3) %s %d" % (_inp["home"], _inp["year"])
    _r = ref.compute(_inp)
    _ru = _runs(_r)
    checkeq(_nm + ": free run is a 2-cycle that flips the NY choice",
            (_ru[0][1], [p[1] for p in _ru[0][2]]), ((1, 3), ["standard", "itemize", "standard"]))
    checkeq(_nm + ": combinations settle (standard NY at pass 2, itemize NY at pass 4)",
            [cy for _, cy, _p in _ru[1:]], [(1, 2), (3, 4), (1, 2), (3, 4)])
    checkeq(_nm + ": warned once", _r["warnings"].count(_NC), 1)
    checkeq(_nm + ": pair choice reported", (_r["detail"]["pairChoice"]["federal"], _r["detail"]["pairChoice"]["ny"]),
            _choice)
    checkeq(_nm + ": values (ny_tax, ny_deduction, fed_total_tax, nj_total_tax, nyc_tax, yonkers_tax)",
            [tuple(rv(_r, j)[k] for k in ("ny_tax", "ny_deduction", "fed_total_tax", "nj_total_tax", "nyc_tax",
                                          "yonkers_tax")) for j in (0, 1)], _want)
    checkeq(_nm + ": total_tax", _r["values"]["total_tax"], _tot)
# a separate household that settles reports no warning, one run, and stops at the first repeat (pass 2 = pass 1)
_r = ref.compute(dict(_R12[0][0], mortgageInterest=40000))
checkeq("loop settled separate household: no warning, one run, settled",
        (_NC in _r["warnings"], len(_r["detail"]["runs"]), _r["detail"]["settled"],
         _r["detail"]["runs"][0]["cycle"][1] - _r["detail"]["runs"][0]["cycle"][0]), (False, 1, True, 1))

# (8) L7: a limit below the first repeat reports the last pass and warns; L8: the rerun uses the same limit.
_r = ref.compute(_R12[0][0], pass_limit=2)
checkeq("loop L7: limit 2 before the repeat at pass 3 -> warned once, 2 passes", (_r["warnings"].count(_NC),
        _r["detail"]["iterations"], _r["detail"]["runs"][0]["cycle"][0]), (1, 2, None))
# one return: 1b' (case 2b; 1b itself settles at pass 3 since ruling 13) repeats at pass 4; limit 3 reports pass 3
# (150,558, federal 82,082) and warns
_r = ref.compute(_inp1b, pass_limit=3)
checkeq("loop L7: joint 1b' with limit 3 reports pass 3 and warns",
        (_r["detail"]["loop"]["reported"], V(_r, "total_tax", "fed_total_tax"), _r["warnings"].count(_NC)),
        (3, (150558, 82082), 1))


# (9) Property: the answer does not depend on the limit (L7: generated households repeat by pass 5). Seeded
# households of every status and home, biased to the loop region (high NY wages, mortgages near the standard
# deductions, withholding with cents), plus every mfs-unsettled pin. Limits 6, 50, 51, 100 must give identical
# values, per-return values, warnings and pair choices.
def _loop_households(n, seed=2712):
    rnd = _random.Random(seed)
    out = []
    statuses, homes = ("joint", "single", "hoh", "separate"), ("NJ", "NY", "NYC", "Yonkers")
    for i in range(n):
        st, hm = statuses[i % 4], homes[(i // 4) % 4]
        sps = []
        for _s in range(1 if st in ("single", "hoh") and rnd.random() < 0.7 else 2):
            ws = rnd.choice(("NY", "NY", "NJ", "none"))
            sal = round(rnd.choice((rnd.uniform(0, 120000), rnd.uniform(150000, 950000))), 2) if ws != "none" else 0
            w = {"fed": None, "ny": None, "nj": None}
            if rnd.random() < 0.2:
                w["ny"] = round(rnd.uniform(0, 30000), 2)
            if rnd.random() < 0.2:
                w["nj"] = round(rnd.uniform(0, 8000), 2)
            if rnd.random() < 0.1:
                w["nyc" if rnd.random() < 0.5 else "yonkers"] = round(rnd.uniform(0, 2000), 2)
            sps.append({"workState": ws, "salary": sal, "withheld": w})
        deps = [{"age": rnd.randrange(0, 20), "student": False} for _d in range(rnd.choice((0, 0, 1, 2)))]
        inp = {"year": rnd.choice((2025, 2026)), "filingStatus": st, "home": hm, "spouses": sps, "dependents": deps,
               "childcare": round(rnd.uniform(0, 12000), 2) if deps else 0,
               "propertyTax": round(rnd.uniform(0, 30000), 2), "mortgageInterest": round(rnd.uniform(0, 40000), 2),
               "donations": round(rnd.choice((0, rnd.uniform(0, 20000))), 2),
               "options": {"ny2026CharityUsesFederalFloor": rnd.random() < 0.5}}
        if st == "separate":
            inp["allocation"] = {"propertyTaxShareA": round(rnd.random(), 2), "mortgageShareA": rnd.choice((0, 1, 0.5))}
        out.append(inp)
    return out


def _limit_view(inp, lim):
    r = ref.compute(inp, pass_limit=lim)
    return json.dumps([r["values"], [x["values"] for x in r.get("returns", [])], sorted(r["warnings"]),
                       r["detail"].get("pairChoice")], sort_keys=True, default=str)


def _limit_check(inp):
    return [_limit_view(inp, lim) for lim in (6, 50, 51, 100)]


_LH = _loop_households(3200) + _PICK
_LV = None
if __name__ == "__main__":      # worker processes find _limit_check in __main__; fork is unavailable on some platforms
    import multiprocessing as _mp
    if "fork" in _mp.get_all_start_methods():
        with _mp.get_context("fork").Pool() as _pool:
            _LV = _pool.map(_limit_check, _LH, chunksize=50)
if _LV is None:
    _LV = [_limit_check(h) for h in _LH]
_bad = [i for i, v in enumerate(_LV) if len(set(v)) != 1]
_nwarn = sum(1 for v in _LV if _NC in v[-1])
checkeq("loop L7 property: %d households (every status and home), limits 6 / 50 / 51 / 100 identical, %d warn"
        % (len(_LH), _nwarn), _bad, [])

# ruling 7: IT-112-R line 26 and NJ-1040NR line 41 are 0 when column A is 0 or less
_r = nyh(2025, "single", "NY", [("NJ", 0)])
checkeq("ruling 7: no income, NJ-1040NR line 41 and resident credit 0",
        (_r["values"]["ny_resident_credit"], _r["values"]["nj_nr_income_pct"] in (None, 0)), (0, True))

# ruling 9: elimination credit investment income = IT-270-I line D: 1040 line 2b + line 3b + line 7a if above 0, each
# rounded as its form line. Interest 4,000.40 + dividends 3,000.40 + gains 2,999.40 + 0.40 (each rounds down) = 9,999
# on the form lines, so the credit is allowed; the raw sum 10,000.60 rounds to 10,001 and would fail the 10,000 test.
_e = nyh(2025, "single", "NYC", [("NY", 20000)], [3], interest=D("4000.40"), ordDividends=D("3000.40"),
         stGains=D("2999.40"), ltGains=D("0.40"))
checkeq("ruling 9: investment income display is the raw sum rounded", _e["values"]["investment_income"], 10001)
check("ruling 9: elimination credit allowed on the form lines (9,999)", _e["values"]["nyc_elimination_credit"] > 0, True)
_e2 = nyh(2025, "single", "NYC", [("NY", 20000)], [3], interest=D("4001"), ordDividends=D("3000"), stGains=D("3000"))
checkeq("ruling 9: form lines 10,001 -> no elimination credit", _e2["values"]["nyc_elimination_credit"], 0)

# ruling 6: the new withholding inputs are labelled in words when negative
_n = nyh(2025, "single", "NYC", [("NY", 50000, {"withheld": {"nyc": -5, "yonkers": -1}})])
checkeq("ruling 6: withholding labels", sorted(w for w in _n["warnings"] if "negative" in w),
        ["spouse A New York City withholding was negative; set to 0", "spouse A Yonkers withholding was negative; set to 0"])
_u = nyh(2025, "joint", 2.0, [("NY", 50000), ("none", 0)])
checkeq("ruling 6: unknown home shown by its string form", sorted(_u["warnings"]), ['Unknown home "2"; New Jersey used.'])


# =====================================================================================================
# Withholding helper (docs/spec.md section 16). Expected numbers are the hand-worked ones of research 32
# section 3 (cases 1 to 13, whole households) and the draft's section 12 (stage level). Row shape as their tables:
# (status, reason, tax, projected_withheld, remaining, extra_total, direct_payment, due_date, balance_after,
#  [(line, share, checks, extra_per_check, step3_add, over_per_check) per person]).
# =====================================================================================================
WP_KEYS = ("status", "reason", "tax", "projected_withheld", "remaining", "extra_total", "direct_payment", "due_date",
           "balance_after")
WP_PERSON = ("line", "share", "checks", "extra_per_check", "step3_add", "over_per_check")


def _wp_row(row, people):
    d = dict(zip(WP_KEYS, row[:9]))
    d["people"] = [dict(zip(WP_PERSON, pr), spouse=i) for i, pr in zip(people, row[9])]
    return d


def wp_return(name, got, people, checks, rows, pf):
    """One READY return: every tax plan (unlisted taxes NOT_APPLICABLE with zeros), people and penalty_free."""
    checkeq(name + " status", got["status"], "READY")
    checkeq(name + " people", got["people"], people)
    for j in ref.WH_TAXES:
        row = rows.get(j) or ("NOT_APPLICABLE", "NONE", 0, 0, 0, 0, 0, None, 0,
                              [("NONE", 0, m, 0, 0, 0) for m in checks])
        checkeq("%s %s plan" % (name, j), got[j], _wp_row(row, people))
    checkeq(name + " penalty_free", got["penalty_free"], dict(zip(("fed", "ny", "nj", "provisional"), pf)))


def wp_empty(name, got, status, people):
    checkeq(name, got, {"status": status, "people": people, "fed": None, "ny": None, "nyc": None, "yonkers": None,
                        "nj": None, "penalty_free": None})


def wp_warn(name, plan, want):
    checkeq(name + " warnings (set)", sorted(set(plan["warnings"])), sorted(want))
    checkeq(name + " warnings each once", len(plan["warnings"]), len(set(plan["warnings"])))


def wp_tax_values(name, vals, want):
    for k, v in want.items():
        check("%s year tax %s" % (name, k), vals[k], v)


WPV = ("fed_total_tax", "fed_addl_medicare_withheld", "ny_tax", "nyc_tax", "yonkers_tax", "nj_total_tax",
       "nj_property_credit", "nj_eitc", "nj_care_credit", "nj_ctc")


def wp_vals(**kw):
    v = dict.fromkeys(WPV, 0)
    v.update(kw)
    return v


def wp_person(ws, salary, paystub=None, yk=False):
    return {"workState": ws, "salary": salary, "yonkersWorker": yk, "paystub": paystub}


def stub(freq, n, pay, td, pc, before=None):
    s = {"frequency": freq, "checksLeft": n, "payPerCheck": pay, "withheldToDate": td, "withheldPerCheck": pc}
    if before is not None:
        s["checksBeforeChange"] = before
    return s


HALF = "%s extra withholding is more than half of each paycheck."
OVERPAY = ("%s extra withholding plus what is already withheld is more than each paycheck; an employer cannot withhold "
           "more than the pay, so pay the rest directly.")

# ---------------- research 32 case 1: NJ home, joint, 2025, both New York jobs, split by pay
_c = ref.compute({"year": 2025, "filingStatus": "joint", "home": "NJ", "spouses": [
    {"workState": "NY", "salary": 150000, "paystub": stub("biweekly", 8, 5769.23, {"fed": 15400, "ny": 6300}, {"fed": 850, "ny": 350})},
    {"workState": "NY", "salary": 90000, "paystub": stub("semimonthly", 8, 3750, {"fed": 5800, "ny": 2900}, {"fed": 360, "ny": 180}, 2)}]})
wp_tax_values("W4H r32 c1", _c["values"], {"fed_total_tax": 35734, "fed_addl_medicare_withheld": 0, "ny_tax": 13437,
                                           "nyc_tax": 0, "yonkers_tax": 0, "nj_total_tax": 0})
wp_return("W4H r32 c1", _c["withholdingPlan"]["returns"][0], [0, 1], [8, 6], {
    "fed": ("INCREASE", "NONE", 35734, 30880, 4854, 4858, 0, None, -4,
            [("W4_STEP4C", 2942, 8, 368, 0, 0), ("W4_STEP4C", 1912, 6, 319, 0, 0)]),
    "ny": ("OVER_WITHHELD", "NONE", 13437, 13440, -3, 0, 0, None, -3, [("NONE", 2, 8, 0, 0, 0), ("NONE", 1, 6, 0, 0, 0)]),
    "nj": ("BALANCED", "NONE", 0, 0, 0, 0, 0, None, 0, [("NONE", 0, 8, 0, 0, 0), ("NONE", 0, 6, 0, 0, 0)])},
    (1281, 0, 0, False))
checkeq("W4H r32 c1 one return", len(_c["withholdingPlan"]["returns"]), 1)
wp_warn("W4H r32 c1", _c["withholdingPlan"], [])

# ---------------- case 2: NJ home, joint, 2026, New York job and New Jersey job, custom share 0.25
_c = ref.compute({"year": 2026, "filingStatus": "joint", "home": "NJ", "withholdingPlan": {"extraShareA": 0.25}, "spouses": [
    {"workState": "NY", "salary": 130000, "paystub": stub("weekly", 10, 2500, {"fed": 18000, "ny": 5600}, {"fed": 400, "ny": 125})},
    {"workState": "NJ", "salary": 70000, "paystub": stub("biweekly", 5, 2692.31, {"fed": 4400, "nj": 1900}, {"fed": 210, "nj": 85}, 1)}]})
wp_tax_values("W4H r32 c2", _c["values"], {"fed_total_tax": 26340, "fed_addl_medicare_withheld": 0, "ny_tax": 6933,
                                           "nj_total_tax": 2999})
wp_return("W4H r32 c2", _c["withholdingPlan"]["returns"][0], [0, 1], [10, 4], {
    "fed": ("DECREASE_STEP3", "NONE", 26340, 27450, -1110, 0, 0, None, -1,
            [("W4_STEP3", 278, 10, 0, 1445, 0), ("W4_STEP3", 832, 4, 0, 5408, 0)]),
    "ny": ("INCREASE", "NONE", 6933, 6850, 83, 90, 0, None, -7, [("IT2104_LINE3", 83, 10, 9, 0, 0), ("NONE", 0, 4, 0, 0, 0)]),
    "nj": ("INCREASE", "NONE", 2999, 2325, 674, 676, 0, None, -2, [("NONE", 0, 10, 0, 0, 0), ("NJW4_LINE5", 674, 4, 169, 0, 0)])},
    (0, 0, 75, True))
wp_warn("W4H r32 c2", _c["withholdingPlan"], [])

# ---------------- case 3: NJ home, single, 2026, New York job, New Jersey tax left (no NJ-W4 line)
_c = ref.compute({"year": 2026, "filingStatus": "single", "home": "NJ", "interest": 40000, "spouses": [
    {"workState": "NY", "salary": 95000, "paystub": stub("semimonthly", 4, 3958.33, {"fed": 12600, "ny": 4000}, {"fed": 600, "ny": 190}, 1)}]})
wp_tax_values("W4H r32 c3", _c["values"], {"fed_total_tax": 21134, "fed_addl_medicare_withheld": 0, "ny_tax": 5092,
                                           "nj_total_tax": 1899})
wp_return("W4H r32 c3", _c["withholdingPlan"]["returns"][0], [0], [3], {
    "fed": ("INCREASE", "NONE", 21134, 15000, 6134, 6135, 0, None, -1, [("W4_STEP4C", 6134, 3, 2045, 0, 0)]),
    "ny": ("INCREASE", "NONE", 5092, 4760, 332, 333, 0, None, -1, [("IT2104_LINE3", 332, 3, 111, 0, 0)]),
    "nj": ("PAY_DIRECTLY_NO_LINE", "OUT_OF_STATE_EMPLOYER", 1899, 0, 1899, 0, 1899, "2027-01-15", 0, [("NONE", 0, 3, 0, 0, 0)])},
    (4021, 0, 1500, True))
wp_warn("W4H r32 c3", _c["withholdingPlan"], [HALF % "Spouse 1"])

# ---------------- case 4: NY home, head of household, 2025, New Jersey job: capped Step 3, New York paid directly
_c = ref.compute({"year": 2025, "filingStatus": "hoh", "home": "NY", "dependents": [{"age": 8}], "spouses": [
    {"workState": "NJ", "salary": 85000, "paystub": stub("biweekly", 6, 3269.23, {"fed": 6200, "nj": 1500}, {"fed": 300, "nj": 70}, 2)}]})
wp_tax_values("W4H r32 c4", _c["values"], {"fed_total_tax": 4825, "fed_addl_medicare_withheld": 0, "ny_tax": 1806,
                                           "nyc_tax": 0, "yonkers_tax": 0, "nj_total_tax": 1785})
wp_return("W4H r32 c4", _c["withholdingPlan"]["returns"][0], [0], [4], {
    "fed": ("DECREASE_STEP3_CAPPED", "NONE", 4825, 8000, -3175, 0, 0, None, -1975, [("W4_STEP3", 3175, 4, 0, 7800, 0)]),
    "ny": ("PAY_DIRECTLY_NO_LINE", "OUT_OF_STATE_EMPLOYER", 1806, 0, 1806, 0, 1806, "2026-01-15", 0, [("NONE", 0, 4, 0, 0, 0)]),
    "nj": ("OVER_WITHHELD", "NONE", 1785, 1920, -135, 0, 0, None, -135, [("NONE", 135, 4, 0, 0, 33)])},
    (0, 1507, 0, False))
wp_warn("W4H r32 c4", _c["withholdingPlan"], [])

# ---------------- case 5: NYC home, single, 2026: state short, city over, combined penalty test
_c = ref.compute({"year": 2026, "filingStatus": "single", "home": "NYC", "spouses": [
    {"workState": "NY", "salary": 120000, "paystub": stub("monthly", 3, 10000, {"fed": 14100, "ny": 4500, "nyc": 3300},
                                                          {"fed": 1150, "ny": 500, "nyc": 280}, 1)}]})
wp_tax_values("W4H r32 c5", _c["values"], {"fed_total_tax": 17570, "fed_addl_medicare_withheld": 0, "ny_tax": 6181,
                                           "nyc_tax": 3904})
wp_return("W4H r32 c5", _c["withholdingPlan"]["returns"][0], [0], [2], {
    "fed": ("INCREASE", "NONE", 17570, 17550, 20, 20, 0, None, 0, [("W4_STEP4C", 20, 2, 10, 0, 0)]),
    "ny": ("INCREASE", "NONE", 6181, 6000, 181, 182, 0, None, -1, [("IT2104_LINE3", 181, 2, 91, 0, 0)]),
    "nyc": ("OVER_WITHHELD", "NONE", 3904, 4140, -236, 0, 0, None, -236, [("NONE", 236, 2, 0, 0, 118)])},
    (0, 0, 0, True))
wp_warn("W4H r32 c5", _c["withholdingPlan"], [])

# ---------------- case 6: Yonkers home, joint, 2026, all on Spouse 1: state and Yonkers each on their own line
_c = ref.compute({"year": 2026, "filingStatus": "joint", "home": "Yonkers", "withholdingPlan": {"extraShareA": 1}, "spouses": [
    {"workState": "NY", "salary": 160000, "paystub": stub("biweekly", 7, 6153.85, {"fed": 19000, "ny": 7000, "yonkers": 1150},
                                                          {"fed": 900, "ny": 380, "yonkers": 63})},
    {"workState": "NY", "salary": 60000, "paystub": stub("weekly", 14, 1153.85, {"fed": 3300, "ny": 1700, "yonkers": 280},
                                                         {"fed": 85, "ny": 45, "yonkers": 7.50}, 2)}]})
wp_tax_values("W4H r32 c6", _c["values"], {"fed_total_tax": 30740, "fed_addl_medicare_withheld": 0, "ny_tax": 12033,
                                           "yonkers_tax": 2016})
wp_return("W4H r32 c6", _c["withholdingPlan"]["returns"][0], [0, 1], [7, 12], {
    "fed": ("INCREASE", "NONE", 30740, 29790, 950, 952, 0, None, -2, [("W4_STEP4C", 950, 7, 136, 0, 0), ("NONE", 0, 12, 0, 0, 0)]),
    "ny": ("INCREASE", "NONE", 12033, 11990, 43, 49, 0, None, -6, [("IT2104_LINE3", 43, 7, 7, 0, 0), ("NONE", 0, 12, 0, 0, 0)]),
    "yonkers": ("INCREASE", "NONE", 2016, 1976, 40, 42, 0, None, -2, [("IT2104_LINE5", 40, 7, 6, 0, 0), ("NONE", 0, 12, 0, 0, 0)])},
    (0, 0, 0, True))
wp_warn("W4H r32 c6", _c["withholdingPlan"], [])

# ---------------- case 7: NJ home, joint, 2025, Yonkers job for Spouse 1, Spouse 2 not working (paystub ignored)
_c = ref.compute({"year": 2025, "filingStatus": "joint", "home": "NJ", "spouses": [
    {"workState": "NY", "workInYonkers": True, "salary": 110000,
     "paystub": stub("semimonthly", 6, 4583.33, {"fed": 6000, "ny": 3600, "yonkers": 300}, {"fed": 400, "ny": 200, "yonkers": 20}, 1)},
    {"workState": "none", "paystub": {"frequency": "weekly"}}]})
wp_tax_values("W4H r32 c7", _c["values"], {"fed_total_tax": 8946, "fed_addl_medicare_withheld": 0, "ny_tax": 4850,
                                           "yonkers_tax": 550, "nj_total_tax": 0})
wp_return("W4H r32 c7", _c["withholdingPlan"]["returns"][0], [0, 1], [5, 0], {
    "fed": ("INCREASE", "NONE", 8946, 8400, 546, 550, 0, None, -4, [("W4_STEP4C", 546, 5, 110, 0, 0), ("NONE", 0, 0, 0, 0, 0)]),
    "ny": ("INCREASE", "NONE", 4850, 4800, 50, 50, 0, None, 0, [("IT2104_LINE3", 50, 5, 10, 0, 0), ("NONE", 0, 0, 0, 0, 0)]),
    "yonkers": ("PAY_DIRECTLY_NO_LINE", "ASK_EMPLOYER_YONKERS", 550, 420, 130, 0, 130, "2026-01-15", 0,
                [("NONE", 0, 5, 0, 0, 0), ("NONE", 0, 0, 0, 0, 0)]),
    "nj": ("BALANCED", "NONE", 0, 0, 0, 0, 0, None, 0, [("NONE", 0, 5, 0, 0, 0), ("NONE", 0, 0, 0, 0, 0)])},
    (0, 0, 0, False))
wp_warn("W4H r32 c7", _c["withholdingPlan"], ["Spouse 2 has no job; pay stub entries ignored."])

# ---------------- case 8: NY home, married filing separately, 2026, only Spouse 1 enters a stub
_c = ref.compute({"year": 2026, "filingStatus": "separate", "home": "NY", "spouses": [
    {"workState": "NY", "salary": 140000, "paystub": stub("biweekly", 4, 5384.62, {"fed": 17800, "ny": 6200}, {"fed": 780, "ny": 300})},
    {"workState": "NJ", "salary": 60000}]})
wp_tax_values("W4H r32 c8 return 0", _c["returns"][0]["values"], {"fed_total_tax": 22469, "fed_addl_medicare_withheld": 0,
                                                                  "ny_tax": 7588, "nj_total_tax": 0})
wp_tax_values("W4H r32 c8 return 1", _c["returns"][1]["values"], {"fed_total_tax": 5023, "ny_tax": 876, "nj_total_tax": 1769})
wp_return("W4H r32 c8 return 0", _c["withholdingPlan"]["returns"][0], [0], [4], {
    "fed": ("INCREASE", "NONE", 22469, 20920, 1549, 1552, 0, None, -3, [("W4_STEP4C", 1549, 4, 388, 0, 0)]),
    "ny": ("INCREASE", "NONE", 7588, 7400, 188, 188, 0, None, 0, [("IT2104_LINE3", 188, 4, 47, 0, 0)])},
    (0, 0, 0, True))
wp_empty("W4H r32 c8 return 1", _c["withholdingPlan"]["returns"][1], "NO_INPUT", [1])
checkeq("W4H r32 c8 two returns", len(_c["withholdingPlan"]["returns"]), 2)
wp_warn("W4H r32 c8", _c["withholdingPlan"], [])

# ---------------- case 9: NJ home, single, 2025, no paychecks left (blank per-check entries count as 0)
_c = ref.compute({"year": 2025, "filingStatus": "single", "home": "NJ", "spouses": [
    {"workState": "NJ", "salary": 75000, "paystub": {"frequency": "weekly", "checksLeft": 0, "payPerCheck": 1442.31,
                                                     "withheldToDate": {"fed": 7400, "nj": 2200}}}]})
wp_tax_values("W4H r32 c9", _c["values"], {"fed_total_tax": 7955, "fed_addl_medicare_withheld": 0, "nj_total_tax": 2597})
wp_return("W4H r32 c9", _c["withholdingPlan"]["returns"][0], [0], [0], {
    "fed": ("PAY_DIRECTLY_TOO_LATE", "TOO_LATE", 7955, 7400, 555, 0, 555, "2026-01-15", 0, [("NONE", 0, 0, 0, 0, 0)]),
    "nj": ("PAY_DIRECTLY_TOO_LATE", "TOO_LATE", 2597, 2200, 397, 0, 397, "2026-01-15", 0, [("NONE", 0, 0, 0, 0, 0)])},
    (0, 0, 0, False))
wp_warn("W4H r32 c9", _c["withholdingPlan"], [])

# ---------------- case 10: NYC home, joint, 2025, partial and out-of-range input
_s1 = {"workState": "NY", "salary": 100000, "paystub": {"frequency": "semimonthly", "checksLeft": 30.7, "checksBeforeChange": "2",
       "payPerCheck": 4166.67, "withheldToDate": {"fed": 2000, "ny": 800, "nyc": 400}, "withheldPerCheck": {"fed": 300, "ny": 160}}}
_w10 = ["withholdingPlan.extraShareA must be between 0 and 1; set to 1.",
        "Spouse 1 paychecks left must be a whole number from 0 to 24; set to 24.",
        "Spouse 1 paychecks before the change is not a number; left blank."]
_c = ref.compute({"year": 2025, "filingStatus": "joint", "home": "NYC", "withholdingPlan": {"extraShareA": 1.7},
                  "spouses": [_s1, {"workState": "none"}]})
wp_tax_values("W4H r32 c10a", _c["values"], {"fed_total_tax": 7746, "fed_addl_medicare_withheld": 0, "ny_tax": 4285,
                                             "nyc_tax": 2729})
wp_return("W4H r32 c10a", _c["withholdingPlan"]["returns"][0], [0, 1], [24, 0], {
    "fed": ("DECREASE_STEP3", "NONE", 7746, 9200, -1454, 0, 0, None, 0, [("W4_STEP3", 1454, 24, 0, 1454, 0), ("NONE", 0, 0, 0, 0, 0)]),
    "ny": ("OVER_WITHHELD", "NONE", 4285, 4640, -355, 0, 0, None, -355, [("NONE", 355, 24, 0, 0, 14), ("NONE", 0, 0, 0, 0, 0)]),
    "nyc": ("MISSING_INPUT", "NONE", 2729, None, None, 0, 0, None, None, [("NONE", 0, 24, 0, 0, 0), ("NONE", 0, 0, 0, 0, 0)])},
    (0, None, 0, False))
wp_warn("W4H r32 c10a", _c["withholdingPlan"], _w10 + ["Spouse 1 New York City withheld so far and withheld per paycheck are both needed."])
_c = ref.compute({"year": 2025, "filingStatus": "joint", "home": "NYC", "withholdingPlan": {"extraShareA": 1.7}, "spouses": [
    _s1, {"workState": "NY", "salary": 40000, "paystub": {"frequency": "biweekly", "checksLeft": 10, "payPerCheck": "1538.46"}}]})
wp_tax_values("W4H r32 c10b", _c["values"], {"fed_total_tax": 13698, "ny_tax": 6700, "nyc_tax": 4185})
wp_empty("W4H r32 c10b", _c["withholdingPlan"]["returns"][0], "INCOMPLETE", [0, 1])
wp_warn("W4H r32 c10b", _c["withholdingPlan"], _w10 + ["Spouse 2 pay per paycheck is not a number; left blank.",
                                                       "Spouse 2 withholding plan needs pay frequency, paychecks left and pay per paycheck."])
_c = ref.compute({"year": 2025, "filingStatus": "joint", "home": "NYC", "withholdingPlan": {"extraShareA": 1.7},
                  "spouses": [_s1, {"workState": "NY", "salary": 40000}]})
wp_empty("W4H r32 c10c", _c["withholdingPlan"]["returns"][0], "INCOMPLETE", [0, 1])
wp_warn("W4H r32 c10c", _c["withholdingPlan"], _w10 + [
    "Spouse 2 works but has no pay stub entries; the withholding plan for this return is incomplete."])

# ---------------- case 11: NJ home, head of household, 2026, Step 3 capped and New Jersey refundable credits
_c = ref.compute({"year": 2026, "filingStatus": "hoh", "home": "NJ", "dependents": [{"age": 4}, {"age": 9}], "spouses": [
    {"workState": "NJ", "salary": 50000, "paystub": stub("weekly", 4, 961.54, {"fed": 2400, "nj": 600}, {"fed": 50, "nj": 12})}]})
wp_tax_values("W4H r32 c11", _c["values"], {"fed_total_tax": -3461, "fed_addl_medicare_withheld": 0, "nj_total_tax": -740,
                                            "nj_property_credit": 0, "nj_eitc": 725, "nj_ctc": 750, "nj_care_credit": 0})
wp_return("W4H r32 c11", _c["withholdingPlan"]["returns"][0], [0], [4], {
    "fed": ("DECREASE_STEP3_CAPPED", "NONE", -3461, 2600, -6061, 0, 0, None, -5861, [("W4_STEP3", 6061, 4, 0, 2600, 0)]),
    "nj": ("OVER_WITHHELD", "NONE", -740, 648, -1388, 0, 0, None, -1388, [("NONE", 1388, 4, 0, 0, 347)])},
    (0, 0, 0, True))
wp_warn("W4H r32 c11", _c["withholdingPlan"], [])

# ---------------- case 12: NJ home, married filing separately, 2025 (extraShareA ignored, no warning)
_c = ref.compute({"year": 2025, "filingStatus": "separate", "home": "NJ", "withholdingPlan": {"extraShareA": 0.3}, "spouses": [
    {"workState": "NJ", "salary": 90000, "paystub": stub("biweekly", 3, 3461.54, {"fed": 9900, "nj": 3500}, {"fed": 420, "nj": 140}, 1)},
    {"workState": "NY", "salary": 70000, "paystub": stub("monthly", 2, 5833.33, {"fed": 5900, "ny": 2700}, {"fed": 480, "ny": 230})}]})
wp_tax_values("W4H r32 c12 return 0", _c["returns"][0]["values"], {"fed_total_tax": 11255, "nj_total_tax": 3545, "ny_tax": 0,
                                                                   "fed_addl_medicare_withheld": 0})
wp_tax_values("W4H r32 c12 return 1", _c["returns"][1]["values"], {"fed_total_tax": 6855, "ny_tax": 3247, "nj_total_tax": 0,
                                                                   "fed_addl_medicare_withheld": 0})
wp_return("W4H r32 c12 return 0", _c["withholdingPlan"]["returns"][0], [0], [2], {
    "fed": ("INCREASE", "NONE", 11255, 11160, 95, 96, 0, None, -1, [("W4_STEP4C", 95, 2, 48, 0, 0)]),
    "nj": ("OVER_WITHHELD", "NONE", 3545, 3920, -375, 0, 0, None, -375, [("NONE", 375, 2, 0, 0, 187)])},
    (0, 0, 0, False))
wp_return("W4H r32 c12 return 1", _c["withholdingPlan"]["returns"][1], [1], [2], {
    "fed": ("DECREASE_STEP3", "NONE", 6855, 6860, -5, 0, 0, None, 0, [("W4_STEP3", 5, 2, 0, 30, 0)]),
    "ny": ("INCREASE", "NONE", 3247, 3160, 87, 88, 0, None, -1, [("IT2104_LINE3", 87, 2, 44, 0, 0)]),
    "nj": ("BALANCED", "NONE", 0, 0, 0, 0, 0, None, 0, [("NONE", 0, 2, 0, 0, 0)])},
    (0, 0, 0, False))
wp_warn("W4H r32 c12", _c["withholdingPlan"], [])

# ---------------- case 13: NJ home, joint, 2026, all on Spouse 2, extra above the paycheck, New Jersey care credit
_c = ref.compute({"year": 2026, "filingStatus": "joint", "home": "NJ", "dependents": [{"age": 2}, {"age": 7}], "childcare": 8000,
                  "withholdingPlan": {"extraShareA": 0}, "spouses": [
    {"workState": "NJ", "salary": 90000, "paystub": stub("biweekly", 3, 3461.54, {"fed": 2900, "nj": 1500}, {"fed": 110, "nj": 60})},
    {"workState": "NJ", "salary": 25000, "paystub": stub("weekly", 3, 480.77, {"fed": 100, "nj": 150}, {"fed": 0, "nj": 5}, 1)}]})
wp_tax_values("W4H r32 c13", _c["values"], {"fed_total_tax": 2943, "fed_addl_medicare_withheld": 0, "nj_total_tax": 2883,
                                            "nj_property_credit": 0, "nj_eitc": 0, "nj_ctc": 0, "nj_care_credit": 420})
wp_return("W4H r32 c13", _c["withholdingPlan"]["returns"][0], [0, 1], [3, 2], {
    "fed": ("OVER_WITHHELD", "NONE", 2943, 3330, -387, 0, 0, None, -387, [("NONE", 0, 3, 0, 0, 0), ("NONE", 387, 2, 0, 0, 193)]),
    "nj": ("INCREASE", "NONE", 2883, 1845, 1038, 1038, 0, None, 0, [("NONE", 0, 3, 0, 0, 0), ("NJW4_LINE5", 1038, 2, 519, 0, 0)])},
    (0, 0, 378, True))
wp_warn("W4H r32 c13", _c["withholdingPlan"], [OVERPAY % "Spouse 2"])

# ---------------- draft section 12 case 1 (research 30 worked example 1), stage level and whole household
_d1 = [wp_person("NY", 119999.88, stub("biweekly", 6, 4615.38, {"fed": 7723.00, "ny": 4743.60}, {"fed": 386.15, "ny": 237.18})),
       wp_person("NY", 79999.92, stub("semimonthly", 6, 3333.33, {"fed": 3929.94, "ny": 2794.86}, {"fed": 218.33, "ny": 155.27}))]
_d1v = wp_vals(fed_total_tax=26340, ny_tax=10666)
_d1rows = {
    "fed": ("INCREASE", "NONE", 26340, 15280, 11060, 11064, 0, None, -4, [("W4_STEP4C", 6422, 6, 1071, 0, 0), ("W4_STEP4C", 4638, 6, 773, 0, 0)]),
    "ny": ("INCREASE", "NONE", 10666, 9893, 773, 774, 0, None, -1, [("IT2104_LINE3", 449, 6, 75, 0, 0), ("IT2104_LINE3", 324, 6, 54, 0, 0)]),
    "nj": ("BALANCED", "NONE", 0, 0, 0, 0, 0, None, 0, [("NONE", 0, 6, 0, 0, 0), ("NONE", 0, 6, 0, 0, 0)])}
_p = ref.plan_withholding(2026, "joint", "NJ", _d1, None, [_d1v])
wp_return("W4H draft c1 stage", _p["returns"][0], [0, 1], [6, 6], _d1rows, (8426, 0, 0, True))
wp_warn("W4H draft c1 stage", _p, [])
_c = ref.compute({"year": 2026, "filingStatus": "joint", "home": "NJ", "spouses": [
    {"workState": "NY", "salary": 119999.88, "paystub": _d1[0]["paystub"]}, {"workState": "NY", "salary": 79999.92, "paystub": _d1[1]["paystub"]}]})
wp_tax_values("W4H draft c1", _c["values"], {"fed_total_tax": 26340, "fed_addl_medicare_withheld": 0, "ny_tax": 10666, "nj_total_tax": 0})
wp_return("W4H draft c1 household", _c["withholdingPlan"]["returns"][0], [0, 1], [6, 6], _d1rows, (8426, 0, 0, True))
# case 1b: extraShareA 1 (all on the higher paying job)
_p = ref.plan_withholding(2026, "joint", "NJ", _d1, {"extraShareA": 1}, [_d1v])
wp_return("W4H draft c1b stage", _p["returns"][0], [0, 1], [6, 6], {
    "fed": ("INCREASE", "NONE", 26340, 15280, 11060, 11064, 0, None, -4, [("W4_STEP4C", 11060, 6, 1844, 0, 0), ("NONE", 0, 6, 0, 0, 0)]),
    "ny": ("INCREASE", "NONE", 10666, 9893, 773, 774, 0, None, -1, [("IT2104_LINE3", 773, 6, 129, 0, 0), ("NONE", 0, 6, 0, 0, 0)]),
    "nj": _d1rows["nj"]}, (8426, 0, 0, True))
wp_warn("W4H draft c1b stage", _p, [])

# ---------------- draft case 2: New York City single filer after a raise (research 30 worked example 2)
_d2 = stub("semimonthly", 6, 4583.33, {"fed": 9327.48, "ny": 3540.60, "nyc": 2686.44}, {"fed": 640.42, "ny": 231.30, "nyc": 172.86})
_d2rows = {
    "fed": ("INCREASE", "NONE", 13176, 13170, 6, 6, 0, None, 0, [("W4_STEP4C", 6, 6, 1, 0, 0)]),
    "ny": ("OVER_WITHHELD", "NONE", 4861, 4928, -67, 0, 0, None, -67, [("NONE", 67, 6, 0, 0, 11)]),
    "nyc": ("OVER_WITHHELD", "NONE", 3175, 3724, -549, 0, 0, None, -549, [("NONE", 549, 6, 0, 0, 91)])}
_p = ref.plan_withholding(2026, "single", "NYC", [wp_person("NY", 99999.96, _d2), wp_person("none", 0)], None,
                          [wp_vals(fed_total_tax=13176, ny_tax=4861, nyc_tax=3175)])
wp_return("W4H draft c2 stage", _p["returns"][0], [0], [6], _d2rows, (0, 0, 0, True))
wp_warn("W4H draft c2 stage", _p, [])
_c = ref.compute({"year": 2026, "filingStatus": "single", "home": "NYC", "spouses": [{"workState": "NY", "salary": 99999.96, "paystub": _d2}]})
wp_tax_values("W4H draft c2", _c["values"], {"fed_total_tax": 13176, "fed_addl_medicare_withheld": 0, "ny_tax": 4861, "nyc_tax": 3175})
wp_return("W4H draft c2 household", _c["withholdingPlan"]["returns"][0], [0], [6], _d2rows, (0, 0, 0, True))

# ---------------- draft case 3: refund with a Step 3 entry; 3b capped; 3c nothing to cut
for _nm, _fed, _row in (
        ("3", (6400, 400), ("DECREASE_STEP3", "NONE", 9000, 10400, -1400, 0, 0, None, 0, [("W4_STEP3", 1400, 10, 0, 3640, 0)])),
        ("3b", (9600, 50), ("DECREASE_STEP3_CAPPED", "NONE", 9000, 10100, -1100, 0, 0, None, -600, [("W4_STEP3", 1100, 10, 0, 1300, 0)])),
        ("3c", (10400, 0), ("OVER_WITHHELD", "NONE", 9000, 10400, -1400, 0, 0, None, -1400, [("NONE", 1400, 10, 0, 0, 140)]))):
    _p = ref.plan_withholding(2026, "single", "NJ", [wp_person("NJ", 78000, stub("biweekly", 10, 3000, {"fed": _fed[0], "nj": 1500},
                                                                                 {"fed": _fed[1], "nj": 60})), wp_person("none", 0)],
                              None, [wp_vals(fed_total_tax=9000, nj_total_tax=2000)])
    wp_return("W4H draft c%s stage" % _nm, _p["returns"][0], [0], [10], {
        "fed": _row, "nj": ("OVER_WITHHELD", "NONE", 2000, 2100, -100, 0, 0, None, -100, [("NONE", 100, 10, 0, 0, 10)])},
        (0, 0, 0, True))
    wp_warn("W4H draft c%s stage" % _nm, _p, [])

# ---------------- draft case 4: married filing separately, NY home, Spouse 1 works NY, Spouse 2 works NJ
_d4 = [wp_person("NY", 60000, stub("monthly", 3, 5000, {"fed": 4000, "ny": 1500}, {"fed": 300, "ny": 150})),
       wp_person("NJ", 78000, stub("weekly", 4, 1500, {"fed": 2400, "nj": 1600}, {"fed": 50, "nj": 30}, 1))]
for _share in (None, {"extraShareA": 0.3}, {"extraShareA": 7}):
    _p = ref.plan_withholding(2026, "separate", "NY", _d4, _share,
                              [wp_vals(fed_total_tax=5000, ny_tax=2000), wp_vals(fed_total_tax=3000, ny_tax=200, nj_total_tax=1800)])
    _nm = "W4H draft c4 share %s" % (_share and _share["extraShareA"])
    wp_return(_nm + " return A", _p["returns"][0], [0], [3], {
        "fed": ("INCREASE", "NONE", 5000, 4900, 100, 102, 0, None, -2, [("W4_STEP4C", 100, 3, 34, 0, 0)]),
        "ny": ("INCREASE", "NONE", 2000, 1950, 50, 51, 0, None, -1, [("IT2104_LINE3", 50, 3, 17, 0, 0)])}, (0, 0, 0, True))
    wp_return(_nm + " return B", _p["returns"][1], [1], [3], {
        "fed": ("INCREASE", "NONE", 3000, 2600, 400, 402, 0, None, -2, [("W4_STEP4C", 400, 3, 134, 0, 0)]),
        "nj": ("INCREASE", "NONE", 1800, 1720, 80, 81, 0, None, -1, [("NJW4_LINE5", 80, 3, 27, 0, 0)]),
        "ny": ("PAY_DIRECTLY_NO_LINE", "OUT_OF_STATE_EMPLOYER", 200, 0, 200, 0, 200, "2027-01-15", 0, [("NONE", 0, 3, 0, 0, 0)])},
        (0, 0, 0, True))
    wp_warn(_nm, _p, [])

# ---------------- draft case 5: New Jersey resident working in New Jersey, joint, Spouse 2 not working
_p = ref.plan_withholding(2026, "joint", "NJ", [
    wp_person("NJ", 144000, stub("semimonthly", 8, 6000, {"fed": 7000.40, "nj": 2200}, {"fed": 300, "nj": 90}, 2)),
    wp_person("none", 0)], None, [wp_vals(fed_total_tax=12000, nj_total_tax=3000)])
wp_return("W4H draft c5 stage", _p["returns"][0], [0, 1], [6, 0], {
    "fed": ("INCREASE", "NONE", 12000, 9400, 2600, 2604, 0, None, -4, [("W4_STEP4C", 2600, 6, 434, 0, 0), ("NONE", 0, 0, 0, 0, 0)]),
    "nj": ("INCREASE", "NONE", 3000, 2920, 80, 84, 0, None, -4, [("NJW4_LINE5", 80, 6, 14, 0, 0), ("NONE", 0, 0, 0, 0, 0)])},
    (1400, 0, 0, True))
wp_warn("W4H draft c5 stage", _p, [])

# ---------------- draft case 6: New York City resident, large extra (half-pay warning)
_p = ref.plan_withholding(2026, "single", "NYC", [
    wp_person("NY", 48000, stub("monthly", 2, 4000, {"fed": 15000, "ny": 3800, "nyc": 2300}, {"fed": 900, "ny": 300, "nyc": 200})),
    wp_person("none", 0)], None, [wp_vals(fed_total_tax=20000, ny_tax=5000, nyc_tax=3000)])
wp_return("W4H draft c6 stage", _p["returns"][0], [0], [2], {
    "fed": ("INCREASE", "NONE", 20000, 16800, 3200, 3200, 0, None, 0, [("W4_STEP4C", 3200, 2, 1600, 0, 0)]),
    "ny": ("INCREASE", "NONE", 5000, 4400, 600, 600, 0, None, 0, [("IT2104_LINE3", 600, 2, 300, 0, 0)]),
    "nyc": ("INCREASE", "NONE", 3000, 2700, 300, 300, 0, None, 0, [("IT2104_LINE4", 300, 2, 150, 0, 0)])},
    (1200, 100, 0, True))
wp_warn("W4H draft c6 stage", _p, [HALF % "Spouse 1"])

# ---------------- draft case 7: Yonkers job for a New Jersey resident
_p = ref.plan_withholding(2026, "single", "NJ", [
    wp_person("NY", 65000, stub("biweekly", 5, 2500, {"fed": 6500, "ny": 2400, "yonkers": 180}, {"fed": 300, "ny": 110, "yonkers": 10}),
              yk=True), wp_person("none", 0)], None, [wp_vals(fed_total_tax=8000, ny_tax=3000, yonkers_tax=250, nj_total_tax=30)])
wp_return("W4H draft c7 stage", _p["returns"][0], [0], [5], {
    "fed": ("BALANCED", "NONE", 8000, 8000, 0, 0, 0, None, 0, [("NONE", 0, 5, 0, 0, 0)]),
    "ny": ("INCREASE", "NONE", 3000, 2950, 50, 50, 0, None, 0, [("IT2104_LINE3", 50, 5, 10, 0, 0)]),
    "yonkers": ("PAY_DIRECTLY_NO_LINE", "ASK_EMPLOYER_YONKERS", 250, 230, 20, 0, 20, "2027-01-15", 0, [("NONE", 0, 5, 0, 0, 0)]),
    "nj": ("PAY_DIRECTLY_NO_LINE", "OUT_OF_STATE_EMPLOYER", 30, 0, 30, 0, 30, "2027-01-15", 0, [("NONE", 0, 5, 0, 0, 0)])},
    (0, 0, 0, True))
wp_warn("W4H draft c7 stage", _p, [])

# ---------------- draft case 8: zero paychecks left (also with every per-check entry blank)
for _nm, _pc1, _pc2 in (("", {"fed": 600, "ny": 250}, {"fed": 700, "nj": 100}), (" per-check blank", {}, {})):
    _p = ref.plan_withholding(2026, "joint", "NJ", [
        wp_person("NY", 130000, stub("biweekly", 0, 5000, {"fed": 18000, "ny": 6100}, _pc1)),
        wp_person("NJ", 48000, stub("monthly", 0, 4000, {"fed": 9000, "nj": 2000}, _pc2))], None,
        [wp_vals(fed_total_tax=30000, ny_tax=6000, nj_total_tax=2500)])
    z = [("NONE", 0, 0, 0, 0, 0)] * 2
    wp_return("W4H draft c8 stage" + _nm, _p["returns"][0], [0, 1], [0, 0], {
        "fed": ("PAY_DIRECTLY_TOO_LATE", "TOO_LATE", 30000, 27000, 3000, 0, 3000, "2027-01-15", 0, z),
        "ny": ("OVER_WITHHELD", "TOO_LATE", 6000, 6100, -100, 0, 0, None, -100, z),
        "nj": ("PAY_DIRECTLY_TOO_LATE", "TOO_LATE", 2500, 2000, 500, 0, 500, "2027-01-15", 0, z)},
        (0, 0, 0, True))
    wp_warn("W4H draft c8 stage" + _nm, _p, [])

# ---------------- draft case 9: no helper input: no withholdingPlan key, every existing output unchanged (invariant 1)
_base9 = {"year": 2026, "filingStatus": "joint", "home": "NJ", "propertyTax": 9000, "dependents": [{"age": 5}],
          "spouses": [{"workState": "NY", "salary": 120000, "withheld": {"fed": 15000, "ny": 6000}}, {"workState": "NJ", "salary": 60000}]}
_r9 = ref.compute(_base9)
check("W4H draft c9 base has no withholdingPlan", "withholdingPlan" in _r9, False)
for _nm, _wp, _ps in (("extraShareA 0.3 alone", {"extraShareA": 0.3}, None), ("extraShareA 2 alone", {"extraShareA": 2}, None),
                      ("paystub {}", None, {}), ("paystub []", None, []), ('paystub frequency ""', None, {"frequency": ""}),
                      ("paystub unknown key", None, {"unknownKey": 5}), ('paystub "x"', None, "x"),
                      ("withheld groups not objects", None, {"withheldToDate": 5, "withheldPerCheck": [1]}),
                      ("all entries null", {"extraShareA": -1}, {"frequency": None, "checksLeft": None, "checksBeforeChange": "",
                                                                 "payPerCheck": None, "withheldToDate": {"fed": None, "nj": ""}})):
    _x = copy.deepcopy(_base9)
    if _wp is not None:
        _x["withholdingPlan"] = _wp
    if _ps is not None:
        for _sp in _x["spouses"]:
            _sp["paystub"] = copy.deepcopy(_ps)
    _r = ref.compute(_x)
    check("W4H draft c9 %s: no withholdingPlan" % _nm, "withholdingPlan" in _r, False)
    checkeq("W4H draft c9 %s: values and warnings unchanged" % _nm, [_r["values"], _r["warnings"], _r["filingStatus"], _r["home"]],
            [_r9["values"], _r9["warnings"], _r9["filingStatus"], _r9["home"]])
# a one-person status never reads spouses[1]: a paystub there alone does not request the helper
_x = {"year": 2025, "filingStatus": "single", "home": "NJ", "spouses": [{"workState": "NJ", "salary": 50000},
      {"workState": "NJ", "salary": 50000, "paystub": stub("weekly", 3, 900, {"fed": 1}, {"fed": 1})}]}
check("W4H single ignores Spouse 2 paystub", "withholdingPlan" in ref.compute(_x), False)

# ---------------- draft case 10: Yonkers resident, state and Yonkers each on their own line (R4)
_p = ref.plan_withholding(2026, "single", "Yonkers", [
    wp_person("NY", 60000, stub("monthly", 4, 5000, {"fed": 10000, "ny": 2800, "yonkers": 500}, {"fed": 500, "ny": 250, "yonkers": 40})),
    wp_person("none", 0)], None, [wp_vals(fed_total_tax=12000, ny_tax=4000, yonkers_tax=700)])
wp_return("W4H draft c10 stage", _p["returns"][0], [0], [4], {
    "fed": ("BALANCED", "NONE", 12000, 12000, 0, 0, 0, None, 0, [("NONE", 0, 4, 0, 0, 0)]),
    "ny": ("INCREASE", "NONE", 4000, 3800, 200, 200, 0, None, 0, [("IT2104_LINE3", 200, 4, 50, 0, 0)]),
    "yonkers": ("INCREASE", "NONE", 700, 660, 40, 40, 0, None, 0, [("IT2104_LINE5", 40, 4, 10, 0, 0)])},
    (0, 0, 0, True))
wp_warn("W4H draft c10 stage", _p, [])

# ---------------- draft case 11: New Jersey refundable credit in the penalty test (whole household: research 32 case 13)
_p = ref.plan_withholding(2026, "joint", "NJ", [
    wp_person("NJ", 90000, stub("biweekly", 3, 3461.54, {"fed": 2900, "nj": 1500}, {"fed": 110, "nj": 60})),
    wp_person("NJ", 25000, stub("weekly", 3, 480.77, {"fed": 100, "nj": 150}, {"fed": 0, "nj": 5}, 1))], None,
    [wp_vals(fed_total_tax=2943, nj_total_tax=2883, nj_care_credit=420)])
_r = _p["returns"][0]
checkeq("W4H draft c11 stage nj projected / remaining", (_r["nj"]["projected_withheld"], _r["nj"]["remaining"]), (1845, 1038))
checkeq("W4H draft c11 stage penalty_free.nj", _r["penalty_free"]["nj"], 378)

# ---------------- draft section 12 outside check: Pub 505 "$4,459 / 49 remaining paydays" gives "$91"
_p = ref.plan_withholding(2026, "single", "NJ", [wp_person("NJ", 60000, stub("weekly", 49, 1200, {"fed": 0, "nj": 0}, {"fed": 0, "nj": 0})),
                                                 wp_person("none", 0)], None, [wp_vals(fed_total_tax=4459)])
_f = _p["returns"][0]["fed"]
checkeq("W4H Pub 505 outside check", (_f["status"], _f["people"][0]["extra_per_check"], _f["extra_total"], _f["balance_after"]),
        ("INCREASE", 91, 4459, 0))


# =====================================================================================================
# Extra Social Security from two or more employers (docs/spec.md section 17): worked cases 1 to 24, H1 to H3,
# the year parameter and the section 17.7 invariants on sample households.
# =====================================================================================================
from decimal import localcontext  # noqa: E402
SSW1 = "%s Social Security withheld is not a number; left blank."
SSW2 = "%s Social Security withheld was negative; set to 0."
SSW3 = "%s Social Security withheld ($%s) differs from the $%s figured from the salary entered; check box 4 of each W-2."
SSW4 = "%s Social Security withheld ($%s) is more than the $%s figured from the salary entered; the salary may leave out a job."
SS_KEYS = ("fed_excess_ss_credit", "fed_excess_ss_credit_a", "fed_excess_ss_credit_b")
_SS_NOKEY = object()
SS_M = {2025: 1091820, 2026: 1143900}


def ssc(x):
    """A reported money value in cents (exact for every value reported here)."""
    with localcontext() as ctx:
        ctx.prec = 400
        return int(D(str(x)) * 100)


from fractions import Fraction as _Fr  # noqa: E402
_SS_MAXD = sys.float_info.max


def ss_rule(c):
    """Spec 17.5 reporting (SS 14, SS 16) from the exact rational c / 100, written independently of ref: a whole
    number up to 2^53 as an int, above the largest double that double with the sign, else the nearest double."""
    x = _Fr(c, 100)
    if x.denominator == 1 and abs(x) <= 2 ** 53:
        return int(x)
    if abs(x) > _Fr(_SS_MAXD):
        return _SS_MAXD if x > 0 else -_SS_MAXD
    return float(x)


def ss_shape(x):
    """Exact structure with types: checkeq rounds numbers to 28 digits, too coarse for these amounts."""
    if isinstance(x, dict):
        return {k: ss_shape(y) for k, y in x.items()}
    if isinstance(x, (list, tuple)):
        return [ss_shape(y) for y in x]
    return (type(x).__name__, x)


def ss_same(got, want):
    return ss_shape(got) == ss_shape(want)


def ssp(ws="NJ", salary=200000, e=_SS_NOKEY, **extra):
    p = {"workState": ws, "salary": salary}
    p.update(extra)
    if e is not _SS_NOKEY:
        p["socialSecurityWithheld"] = e
    return p


def ss_inp(year, status, people, **kw):
    inp = {"year": year, "filingStatus": status, "spouses": people}
    inp.update(kw)
    return inp


def ss_strip(inp):
    out = copy.deepcopy(inp)
    for s in out.get("spouses") or []:
        if isinstance(s, dict):
            s.pop("socialSecurityWithheld", None)
    return out


def _ss_given(v):
    if v is None or v == "" or isinstance(v, bool) or not isinstance(v, (int, float, D)):
        return False
    return D(str(v)).is_finite()


def _ss_expect_credit(inp):
    """Spec 17.5 step 1 written independently of ref: per person in P, max(0, Cents(E) - M), or None when not given."""
    status = inp.get("filingStatus") or "joint"
    P = [0] if status in ("single", "hoh") else [0, 1]
    M = SS_M[inp["year"]]
    out = {}
    for i in P:
        s = inp["spouses"][i] if i < len(inp["spouses"]) else {}
        v = s.get("socialSecurityWithheld")
        if not _ss_given(v):
            out[i] = None
            continue
        x = D(str(v))
        with localcontext() as ctx:
            ctx.prec = 400                                                              # 1e300 entries stay exact
            e = 0 if x < 0 else int((x * 100).to_integral_value(rounding="ROUND_HALF_UP"))
        out[i] = max(0, e - M)
    return out


_SS_RE = None


def ss_inv(name, inp):
    """Section 17.7 invariants 1 to 5, 10, 11 and 12 for one input against the same input with every entry removed."""
    global _SS_RE
    import re
    if _SS_RE is None:
        _SS_RE = re.compile(r"^Spouse [12] Social Security withheld (is not a number; left blank\.|was negative; set to 0\.|"
                            r"\(\$\d+\.\d\d\) differs from the \$\d+\.\d\d figured from the salary entered; check box 4 of "
                            r"each W-2\.|\(\$\d+\.\d\d\) is more than the \$\d+\.\d\d figured from the salary entered; the "
                            r"salary may leave out a job\.)$")
    r, r0 = ref.compute(inp), ref.compute(ss_strip(inp))
    exp = _ss_expect_credit(inp)
    given = any(c is not None for c in exp.values())
    sep = "returns" in r
    places = [r["values"]] + ([x["values"] for x in r["returns"]] if sep else [])
    places0 = [r0["values"]] + ([x["values"] for x in r0["returns"]] if sep else [])
    ok = True
    parts = [exp.get(0) or 0, exp.get(1) or 0]
    for n, (v, v0) in enumerate(zip(places, places0)):
        has = [k in v for k in SS_KEYS]
        ok &= has == [given] * 3                                                       # 17.6 present only when used
        ok &= set(v) - set(SS_KEYS) == set(v0)
        ok &= all(v[k] == v0[k] and type(v[k]) is type(v0[k]) for k in v0 if k != "fed_balance")   # invariant 2
        if not given:
            ok &= v["fed_balance"] == v0["fed_balance"] and type(v["fed_balance"]) is type(v0["fed_balance"])
            continue
        want = parts if n == 0 else [parts[0] if n == 1 else 0, parts[1] if n == 2 else 0]
        # invariants 5 and 3 in exact cents, each reported per 17.5 (SS 14, SS 16): value and int/float type
        ok &= ss_same([v[k] for k in SS_KEYS], [ss_rule(x) for x in [want[0] + want[1]] + want])      # invariant 5
        ok &= ss_same(v["fed_balance"], ss_rule(ssc(v0["fed_balance"]) - (want[0] + want[1])))       # invariant 3
        ok &= list(v).index("fed_excess_ss_credit") == list(v).index("fed_withheld") + 1  # key order
        ok &= list(v).index("fed_balance") == list(v).index("fed_excess_ss_credit_b") + 1
    if sep and given:                                    # invariant 10: household = sum of the returns in exact cents
        ok &= ssc(places0[0]["fed_balance"]) == ssc(places0[1]["fed_balance"]) + ssc(places0[2]["fed_balance"])
    w, w0 = set(r["warnings"]), set(r0["warnings"])
    ok &= w0 <= w and all(_SS_RE.match(x) for x in w - w0)                               # invariant 4
    ok &= len(r["warnings"]) == len(w) or not sep
    for t in ("Spouse 1", "Spouse 2"):                                                  # invariant 12
        ok &= not (any(x.startswith(t) and "differs from" in x for x in w) and
                   any(x.startswith(t) and "is more than" in x for x in w))
    ok &= (r["filingStatus"], r["home"]) == (r0["filingStatus"], r0["home"])
    ok &= r["detail"].get("pairChoice") == r0["detail"].get("pairChoice")
    ok &= ("withholdingPlan" in r) == ("withholdingPlan" in r0)                         # invariant 11
    if "withholdingPlan" in r:
        p, p0 = r["withholdingPlan"], r0["withholdingPlan"]
        ok &= p["warnings"] == p0["warnings"]
        for x, x0 in zip(p["returns"], p0["returns"]):
            for k in x:
                if k == "penalty_free" and x[k] is not None:
                    ok &= {a: b for a, b in x[k].items() if a != "fed"} == {a: b for a, b in x0[k].items() if a != "fed"}
                elif k != "fed":
                    ok &= x[k] == x0[k]
    check("SSX inv %s" % name, ok, True)
    return r, r0


def ss_new_warnings(r, r0):
    return sorted(set(r["warnings"]) - set(r0["warnings"]))


def ss_case(name, inp, credit, a=None, b=0, warn=()):
    """Whole household: the three keys (dollars as the spec states them), the added warnings exactly, invariants."""
    r, r0 = ss_inv(name, inp)
    v = r["values"]
    checkeq("SSX %s keys" % name, [v.get(k) for k in SS_KEYS], [credit, credit if a is None else a, b])
    checkeq("SSX %s warnings added" % name, ss_new_warnings(r, r0), sorted(warn))
    return r, r0


def ss_stage(year, status, entries, values, returns=None):
    """ref.apply_ss_credit on given output values: entries {i: dollars or None}."""
    E = {i: (None if e is None else ssc(e)) for i, e in entries.items()}
    values = dict(values)
    returns = [dict(x) for x in returns] if returns else None
    ref.apply_ss_credit(year, status, E, values, returns)
    return values, returns


def fbv(t, w, a=0):
    """A values dict with the federal keys in the engine's order."""
    return {"fed_total_tax": t, "fed_withheld": w, "fed_addl_medicare_withheld": a, "fed_balance": t - w - a, "ss_a": 0}


# ---------------- 17.4 year parameter: ssMaxTax = ssBase x 6.2% to the cent
for _y in (2025, 2026):
    checkeq("SSX ssMaxTax %d = ssBase x 6.2%%" % _y, ref.PARAMS[_y]["ss_max_tax"], ref.PARAMS[_y]["ss_base"] * D("0.062"))
    checkeq("SSX M cents %d" % _y, ref.ss_max_cents(_y), SS_M[_y])
checkeq("SSX ssMaxTax 2025 printed", ref.PARAMS[2025]["ss_max_tax"], D("10918.20"))
checkeq("SSX ssMaxTax 2026 printed", ref.PARAMS[2026]["ss_max_tax"], D("11439.00"))
checkeq("SSX tolerance", ref.SS_CHECK_TOLERANCE_CENTS, 100)
checkeq("SSX fill-in format", [ref._ss_fmt(c) for c in (1050000, 0, 607701, 100000000000000000)],
        ["10500.00", "0.00", "6077.01", "1000000000000000.00"])

# ---------------- worked cases 1 to 24 (spec 17.11)
ss_case("c1 F1", ss_inp(2025, "single", [ssp(salary=190000, e=11780.00)]), 861.80)
_r, _r0 = ss_case("c2 F2", ss_inp(2026, "single", [ssp("NY", 140000, e=8680.00)]), 0)
checkeq("SSX c2 every other key as before", {k: x for k, x in _r["values"].items() if k not in SS_KEYS}, _r0["values"])
ss_case("c3 F3", ss_inp(2026, "single", [ssp(e=13299.00)]), 1860)
ss_case("c4 F4", ss_inp(2025, "single", [ssp(salary=185000, e=11470.00)]), 551.80)
ss_case("c5 F5 never pooled", ss_inp(2026, "joint", [ssp("NY", 220000, e=13640.00), ssp("NJ", 60000, e=3720.00)]), 2201, 2201, 0)
ss_case("c6 F6 at the maximum", ss_inp(2025, "single", [ssp(e=10918.20)]), 0)
for _y, _e in ((2025, 10918.26), (2026, 11439.06)):
    _s = ss_stage(_y, "single", {0: _e}, fbv(5000, 4700))[0]
    checkeq("SSX c7 F7 %d stage" % _y, [_s[k] for k in SS_KEYS + ("fed_balance",)], [0.06, 0.06, 0, 299.94])
    _b = ss_inp(_y, "single", [ssp(e=_e)])
    _t = ref.compute(ss_strip(_b))["values"]
    _b["spouses"][0]["withheld"] = {"fed": _t["fed_total_tax"] - _t["fed_addl_medicare_withheld"] - 300}
    _r, _r0 = ss_case("c7 F7 %d household" % _y, _b, 0.06)
    checkeq("SSX c7 F7 %d household fed_balance before / after" % _y, [_r0["values"]["fed_balance"], _r["values"]["fed_balance"]],
            [300, 299.94])
ss_case("c8 F8 first note", ss_inp(2026, "single", [ssp("NY", 190000, e=10500.00)]), 0,
        warn=[SSW3 % ("Spouse 1", "10500.00", "11439.00")])
checkeq("SSX c8 warning text", SSW3 % ("Spouse 1", "10500.00", "11439.00"),
        "Spouse 1 Social Security withheld ($10500.00) differs from the $11439.00 figured from the salary entered; check box 4 of each W-2.")
ss_case("c9 F9 one employer, help text", ss_inp(2026, "single", [ssp(e=11439.00)]), 0)
ss_case("c9 F9 entered against the help text", ss_inp(2026, "single", [ssp(e=11600.00)]), 161)
ss_case("c10 F10 reading 1", ss_inp(2025, "single", [ssp(e=12918.20)]), 2000)
ss_case("c10 F10 entered raw", ss_inp(2025, "single", [ssp(e=13000.00)]), 2081.80)
# case 11: separate, stage with the stated return values, then a whole household
_v, _rs = ss_stage(2026, "separate", {0: 12000.00, 1: 12439.00}, fbv(50000, 49500), [fbv(30000, 31000), fbv(20000, 18500)])
checkeq("SSX c11 return 0", [_rs[0][k] for k in SS_KEYS + ("fed_balance",)], [561, 561, 0, -1561])
checkeq("SSX c11 return 1", [_rs[1][k] for k in SS_KEYS + ("fed_balance",)], [1000, 0, 1000, 500])
checkeq("SSX c11 household", [_v[k] for k in SS_KEYS + ("fed_balance",)], [1561, 561, 1000, -1061])
checkeq("SSX c11 return 1 fed_balance reported as an integer", type(_rs[1]["fed_balance"]) is int, True)
_r, _ = ss_case("c11 household", ss_inp(2026, "separate", [ssp(e=12000.00), ssp(e=12439.00)]), 1561, 561, 1000)
checkeq("SSX c11 household returns", [[rv(_r, q)[k] for k in SS_KEYS] for q in (0, 1)], [[561, 561, 0], [1000, 0, 1000]])
_v = ss_stage(2025, "joint", {0: 11780.00, 1: None}, fbv(40000, 42000))[0]
checkeq("SSX c12 refund grows", [_v[k] for k in SS_KEYS + ("fed_balance",)], [861.80, 861.80, 0, -2861.80])
ss_case("c12 household", ss_inp(2025, "joint", [ssp(e=11780.00), ssp()]), 861.80, 861.80, 0)
_v = ss_stage(2026, "joint", {0: 13640.00, 1: None}, fbv(50000, 45000, 180))[0]
checkeq("SSX c13 owed shrinks", [_v[k] for k in SS_KEYS + ("fed_balance", "fed_total_tax", "fed_withheld")],
        [2201, 2201, 0, 2619, 50000, 45000])
_r, _r0 = ss_case("c13 household", ss_inp(2026, "joint", [ssp(salary=300000, e=13640.00), ssp()]), 2201, 2201, 0)
checkeq("SSX c13 household unchanged keys", [_r["values"][k] for k in ("total_tax", "fed_total_tax", "ss_a", "payroll_total", "take_home")],
        [_r0["values"][k] for k in ("total_tax", "fed_total_tax", "ss_a", "payroll_total", "take_home")])
_v = ss_stage(2026, "single", {0: 13299.00}, fbv(25000, 24000))[0]
checkeq("SSX c14 owed becomes refund", [_v["fed_balance"], type(_v["fed_balance"]) is int], [-860, True])
_v = ss_stage(2025, "single", {0: 11470.00}, fbv(12000, 12000))[0]
checkeq("SSX c15 assumed withholding stage", [_v["fed_withheld"], _v["fed_balance"]], [12000, -551.80])
_r, _r0 = ss_case("c15 assumed withholding household", ss_inp(2025, "single", [ssp(salary=185000, e=11470.00)]), 551.80)
checkeq("SSX c15 household", [_r0["values"]["fed_balance"], _r["values"]["fed_balance"], _r["values"]["fed_withheld"]],
        [0, -551.80, _r["values"]["fed_total_tax"] - _r["values"]["fed_addl_medicare_withheld"]])
# case 16: blank and cleaning, on every status
for _st in ("single", "joint", "separate", "hoh"):
    _two = _st in ("joint", "separate")
    _base = ss_inp(2026, _st, [ssp(), ssp("NY", 90000)] if _two else [ssp()])
    _rb = ref.compute(_base)
    for _blank in (None, ""):
        _x = copy.deepcopy(_base)
        for _s in _x["spouses"]:
            _s["socialSecurityWithheld"] = _blank
        checkeq("SSX c16a %s %r byte-identical" % (_st, _blank), json.dumps(ref.compute(_x), sort_keys=False, default=str),
                json.dumps(_rb, sort_keys=False, default=str))
        ss_inv("c16a %s %r" % (_st, _blank), _x)
    _x = copy.deepcopy(_base)
    _x["spouses"][0]["socialSecurityWithheld"] = 0
    _r, _r0 = ss_case("c16b %s E=0" % _st, _x, 0)
    if _st == "separate":
        checkeq("SSX c16b separate returns keys 0", [[rv(_r, q)[k] for k in SS_KEYS] for q in (0, 1)], [[0, 0, 0], [0, 0, 0]])
    _x["spouses"][0]["socialSecurityWithheld"] = -50
    ss_case("c16c %s E=-50" % _st, _x, 0, warn=[SSW2 % "Spouse 1"])
    for _bad in ("abc", " ", "500", True, [5], {"a": 1}, False):
        _x["spouses"][0]["socialSecurityWithheld"] = _bad
        _r, _r0 = ss_case("c16d %s %r" % (_st, _bad), _x, None, None, None, warn=[SSW1 % "Spouse 1"])
        checkeq("SSX c16d %s %r otherwise identical" % (_st, _bad), [_r["values"], _r.get("returns"), _r.get("withholdingPlan")],
                [_r0["values"], _r0.get("returns"), _r0.get("withholdingPlan")])
_x = ss_inp(2026, "joint", [ssp(e=-1), ssp(e="x")])
ss_case("c16 both spouses tagged", _x, 0, 0, 0, warn=[SSW2 % "Spouse 1", SSW1 % "Spouse 2"])
# case 17: one-person status never reads spouses[1]
for _st in ("single", "hoh"):
    for _e2 in (20000, "x", -5, 0):
        _x = ss_inp(2026, _st, [ssp(), ssp(e=_e2)])
        _y = ss_inp(2026, _st, [ssp(), ssp()])
        checkeq("SSX c17 %s spouses[1] %r ignored" % (_st, _e2), json.dumps(ref.compute(_x), default=str),
                json.dumps(ref.compute(_y), default=str))
# case 18: tolerance on the first note
_h18 = {"healthPremiums": 2000}
checkeq("SSX c18 own figure", ref.ss_own_figure(2025, D(98000)), 607600)
ss_case("c18a |E - S| = 100", ss_inp(2025, "single", [ssp("NY", 100000, e=6077.00, **_h18)]), 0)
ss_case("c18b |E - S| = 101", ss_inp(2025, "single", [ssp("NY", 100000, e=6077.01, **_h18)]), 0,
        warn=["Spouse 1 Social Security withheld ($6077.01) differs from the $6076.00 figured from the salary entered; check box 4 of each W-2."])
ss_case("c18c one W-2 left out", ss_inp(2025, "single", [ssp("NY", 100000, e=5580.00, **_h18)]), 0,
        warn=["Spouse 1 Social Security withheld ($5580.00) differs from the $6076.00 figured from the salary entered; check box 4 of each W-2."])
# case 19: large entry, exact integers
_v = ss_stage(2026, "single", {0: 1e15}, fbv(10000, 10000))[0]
checkeq("SSX c19 stage credit", [_v["fed_excess_ss_credit"], _v["fed_balance"]], [999999999988561, -999999999988561])
checkeq("SSX c19 credit cents exact", ssc(_v["fed_excess_ss_credit"]), 99999999998856100)
checkeq("SSX c19 integers reported", [type(_v["fed_excess_ss_credit"]) is int, type(_v["fed_balance"]) is int], [True, True])
ss_case("c19 household", ss_inp(2026, "single", [ssp(e=1e15)]), 999999999988561)
for _big in (1e9, 1e13, 1e300, 12345678901.235):
    ss_inv("large %r" % _big, ss_inp(2026, "joint", [ssp(e=_big), ssp(e=_big)]))
_v = ss_stage(2026, "single", {0: 1e300}, fbv(10000, 10000))[0]
checkeq("SSX 1e300 credit = float(c) / 100", _v["fed_excess_ss_credit"], float(10 ** 302 - 1143900) / 100)
# case 20: second note
ss_case("c20 second note", ss_inp(2025, "single", [ssp("NY", 100000, e=11780.00)]), 861.80,
        warn=["Spouse 1 Social Security withheld ($11780.00) is more than the $6200.00 figured from the salary entered; the salary may leave out a job."])
# case 21: salary at or above the base
ss_case("c21a salary at the base", ss_inp(2026, "single", [ssp(salary=184500, e=13299.00)]), 1860)
ss_case("c21b salary above the base", ss_inp(2026, "single", [ssp(salary=250000, e=13299.00)]), 1860)
# case 22: second note tolerance
checkeq("SSX c22 own figures", [ref.ss_own_figure(2025, D("176083.87")), ref.ss_own_figure(2025, D("176083.79"))], [1091720, 1091719])
ss_case("c22a M - S = 100", ss_inp(2025, "single", [ssp(salary=176083.87, e=11000.00)]), 81.80)
ss_case("c22b M - S = 101", ss_inp(2025, "single", [ssp(salary=176083.79, e=11000.00)]), 81.80,
        warn=["Spouse 1 Social Security withheld ($11000.00) is more than the $10917.19 figured from the salary entered; the salary may leave out a job."])
# case 23: not working
ss_case("c23a not working, above M", ss_inp(2026, "single", [ssp("none", 0, e=12000.00)]), 561,
        warn=["Spouse 1 Social Security withheld ($12000.00) is more than the $0.00 figured from the salary entered; the salary may leave out a job."])
ss_case("c23b not working, below M", ss_inp(2026, "single", [ssp("none", 0, e=500.00)]), 0,
        warn=["Spouse 1 Social Security withheld ($500.00) differs from the $0.00 figured from the salary entered; check box 4 of each W-2."])
# case 24: separate, only Spouse 2 entered
_v, _rs = ss_stage(2026, "separate", {0: None, 1: 12439.00}, fbv(50000, 49500), [fbv(30000, 31000), fbv(20000, 18500)])
checkeq("SSX c24 return 0", [_rs[0][k] for k in SS_KEYS + ("fed_balance",)], [0, 0, 0, -1000])
checkeq("SSX c24 return 1", [_rs[1][k] for k in SS_KEYS + ("fed_balance",)], [1000, 0, 1000, 500])
checkeq("SSX c24 household", [_v[k] for k in SS_KEYS + ("fed_balance",)], [1000, 0, 1000, -500])
_r, _ = ss_case("c24 household", ss_inp(2026, "separate", [ssp(), ssp(e=12439.00)]), 1000, 0, 1000)
checkeq("SSX c24 household returns", [[rv(_r, q)[k] for k in SS_KEYS] for q in (0, 1)], [[0, 0, 0], [1000, 0, 1000]])
# joint: both notes in one household, one per person
ss_case("joint both notes", ss_inp(2025, "joint", [ssp("NY", 100000, e=11780.00), ssp("NJ", 50000, e=2000.00)]), 861.80, 861.80, 0,
        warn=[SSW4 % ("Spouse 1", "11780.00", "6200.00"), SSW3 % ("Spouse 2", "2000.00", "3100.00")])
# cents with a third decimal at a half: Cents rule rounds half up
ss_case("third decimal half", ss_inp(2025, "single", [ssp(e=10918.205)]), 0.01)

# ---------------- helper cases H1 to H3 (spec 17.8, 17.11)
_p = ref.plan_withholding(2026, "single", "NJ", [wp_person("NJ", 78000, stub("biweekly", 10, 3000, {"fed": 6400, "nj": 1500},
                                                                            {"fed": 400, "nj": 60})), wp_person("none", 0)],
                          None, [wp_vals(fed_total_tax=9000, nj_total_tax=2000, fed_excess_ss_credit=1860)])
wp_return("SSX H1 stage", _p["returns"][0], [0], [10], {
    "fed": ("DECREASE_STEP3", "NONE", 7140, 10400, -3260, 0, 0, None, 0, [("W4_STEP3", 3260, 10, 0, 8476, 0)]),
    "nj": ("OVER_WITHHELD", "NONE", 2000, 2100, -100, 0, 0, None, -100, [("NONE", 100, 10, 0, 0, 10)])}, (0, 0, 0, True))
wp_warn("SSX H1 stage", _p, [])
_p = ref.plan_withholding(2026, "joint", "NJ", [
    wp_person("NJ", 144000, stub("semimonthly", 8, 6000, {"fed": 7000.40, "nj": 2200}, {"fed": 300, "nj": 90}, 2)),
    wp_person("none", 0)], None, [wp_vals(fed_total_tax=12000, nj_total_tax=3000, fed_excess_ss_credit=551.55)])
wp_return("SSX H2 stage", _p["returns"][0], [0, 1], [6, 0], {
    "fed": ("INCREASE", "NONE", 11449, 9400, 2049, 2052, 0, None, -3, [("W4_STEP4C", 2049, 6, 342, 0, 0), ("NONE", 0, 0, 0, 0, 0)]),
    "nj": ("INCREASE", "NONE", 3000, 2920, 80, 84, 0, None, -4, [("NJW4_LINE5", 80, 6, 14, 0, 0), ("NONE", 0, 0, 0, 0, 0)])},
    (849, 0, 0, True))
wp_warn("SSX H2 stage", _p, [])
checkeq("SSX H2 invariant 9: remaining = ceil(fed_balance with projected)", _p["returns"][0]["fed"]["remaining"],
        -((-(100 * (12000 - 9400) - 55155)) // 100))
_z = [("NONE", 0, 0, 0, 0, 0)] * 2
_p = ref.plan_withholding(2026, "joint", "NJ", [
    wp_person("NY", 130000, stub("biweekly", 0, 5000, {"fed": 18000, "ny": 6100}, {"fed": 600, "ny": 250})),
    wp_person("NJ", 48000, stub("monthly", 0, 4000, {"fed": 9000, "nj": 2000}, {"fed": 700, "nj": 100}))], None,
    [wp_vals(fed_total_tax=30000, ny_tax=6000, nj_total_tax=2500, fed_excess_ss_credit=3000)])
wp_return("SSX H3 stage", _p["returns"][0], [0, 1], [0, 0], {
    "fed": ("BALANCED", "NONE", 27000, 27000, 0, 0, 0, None, 0, _z),
    "ny": ("OVER_WITHHELD", "TOO_LATE", 6000, 6100, -100, 0, 0, None, -100, _z),
    "nj": ("PAY_DIRECTLY_TOO_LATE", "TOO_LATE", 2500, 2000, 500, 0, 500, "2027-01-15", 0, _z)}, (0, 0, 0, True))
wp_warn("SSX H3 stage", _p, [])
# F from the reported value: 551.55 -> 551, 1860 -> 1860, missing -> 0 (spec 17.8 and 16.7.1)
_p = ref.plan_withholding(2026, "single", "NJ", [wp_person("NJ", 78000, stub("biweekly", 10, 3000, {"fed": 6400, "nj": 1500},
                                                                            {"fed": 400, "nj": 60})), wp_person("none", 0)],
                          None, [wp_vals(fed_total_tax=9000, nj_total_tax=2000, fed_excess_ss_credit=0.99)])
checkeq("SSX helper F = floor(0.99) = 0", _p["returns"][0]["fed"]["tax"], 9000)

# ---------------- whole households with a pay stub: helper invariants 9 and 11 with the credit
for _e in (11000.00, 12000.55, 13299.00, 22878.00):
    _x = ss_inp(2026, "single", [ssp("NJ", 210000, e=_e, paystub=stub("biweekly", 10, 8000, {"fed": 30000, "nj": 9000},
                                                                     {"fed": 1500, "nj": 400}))])
    _r, _r0 = ss_inv("helper household %s" % _e, _x)
    _f, _vv = _r["withholdingPlan"]["returns"][0]["fed"], _r["values"]
    _bal = 100 * (_vv["fed_total_tax"] - _f["projected_withheld"] - _vv["fed_addl_medicare_withheld"]) - ssc(_vv["fed_excess_ss_credit"])
    checkeq("SSX helper household %s invariant 9" % _e, _f["remaining"], -((-_bal) // 100))
    checkeq("SSX helper household %s tax = T - F" % _e, _f["tax"],
            _vv["fed_total_tax"] - _vv["fed_addl_medicare_withheld"] - ssc(_vv["fed_excess_ss_credit"]) // 100)

# ---------------- sample households: invariants with and without an entry, every status and home (17.7)
_ss_rng = _random.Random(20261214)
_SS_ENTRIES = [None, "", 0, -50, "abc", True, 5000, 6200.00, 10918.19, 10918.20, 10918.21, 11438.99, 11439.00, 11439.01,
               13299.00, 22878.00, 34317.00, 0.005, 12345.675]
for _n in range(160):
    _y = _ss_rng.choice([2025, 2026])
    _st = _ss_rng.choice(["joint", "single", "hoh", "separate"])
    _home = _ss_rng.choice(["NJ", "NY", "NYC", "Yonkers"])
    _ppl = []
    for _i in range(2):
        _ws = _ss_rng.choice(["NY", "NJ", "NJ", "none"])
        _sal = 0 if _ws == "none" else _ss_rng.choice([30000, 99000, 176100, 184500, 260000]) + _ss_rng.randint(0, 999)
        _p_ = ssp(_ws, _sal, healthPremiums=_ss_rng.choice([0, 0, 2400]), k401=_ss_rng.choice([0, 10000]))
        if _ss_rng.random() < 0.8:
            _p_["socialSecurityWithheld"] = _ss_rng.choice(_SS_ENTRIES)
        if _ss_rng.random() < 0.3:
            _p_["withheld"] = {"fed": _ss_rng.choice([0, 5000, 40000])}
        _ppl.append(_p_)
    _x = ss_inp(_y, _st, _ppl, home=_home, dependents=[{"age": 7}] if _st == "hoh" or _ss_rng.random() < 0.3 else [],
                propertyTax=_ss_rng.choice([0, 12000]), donations=_ss_rng.choice([0, 3000]))
    _r, _r0 = ss_inv("sample %d" % _n, _x)
    if _st == "joint":                                                                  # invariant 8: joint swap
        _sw = copy.deepcopy(_x)
        _sw["spouses"] = [_sw["spouses"][1], _sw["spouses"][0]]
        _rs_ = ref.compute(_sw)
        _ok = all(_rs_["values"][k] == _r["values"][k] for k in ("fed_excess_ss_credit", "fed_balance") if k in _r["values"])
        if "fed_excess_ss_credit" in _r["values"]:
            _ok &= (_rs_["values"]["fed_excess_ss_credit_a"], _rs_["values"]["fed_excess_ss_credit_b"]) == \
                (_r["values"]["fed_excess_ss_credit_b"], _r["values"]["fed_excess_ss_credit_a"])
        check("SSX inv 8 joint swap sample %d" % _n, _ok, True)
    # invariant 7: the credit keys do not depend on home, workState or salary
    _x2 = copy.deepcopy(_x)
    _x2["home"] = "NJ" if _home != "NJ" else "NYC"
    for _s in _x2["spouses"]:
        _s["workState"], _s["salary"] = "none", 0
    _r2 = ref.compute(_x2)
    checkeq("SSX inv 7 sample %d" % _n, [_r2["values"].get(k) for k in SS_KEYS], [_r["values"].get(k) for k in SS_KEYS])

# ---------------- rulings SS 14 and SS 16: reporting a cent amount of any size (spec 17.5), helper C (spec 17.8)
import math as _math  # noqa: E402


def _ss16_entry_cents(e):
    """Cents of an entry from its shortest decimal string, exactly (half up)."""
    q = _Fr(repr(e)) * 100
    return (q.numerator * 2 + q.denominator) // (2 * q.denominator)


def _ss16_finite(x):
    """Every number in a structure is an int or a finite float."""
    if isinstance(x, dict):
        return all(_ss16_finite(y) for y in x.values())
    if isinstance(x, (list, tuple)):
        return all(_ss16_finite(y) for y in x)
    return not isinstance(x, float) or _math.isfinite(x)


def _ss16_run(inp):
    try:
        return ref.compute(inp), None
    except Exception as ex:                                                                 # noqa: BLE001
        return None, repr(ex)


def _ss16_values(r):
    return [r["values"]] + [x["values"] for x in r.get("returns", [])]


def ss14eq(name, got, want):
    check(name, ss_same(got, want), True)


_SS16_STUB = stub("biweekly", 10, 8000, {"fed": 30000, "nj": 9000}, {"fed": 1500, "nj": 400})
SS16_RESULTS = []


def _ss16_check(nm, inp, people_cents):
    """people_cents: the exact credit cents of Spouse 1 and Spouse 2 computed here. Checks every place against
    ss_rule of exact cents, finiteness, JSON, and the helper (with a pay stub on every person) reading the double."""
    r, err = _ss16_run(inp)
    _r0, err0 = _ss16_run(ss_strip(inp))
    ss14eq(nm + " no exception", [err, err0], [None, None])
    if r is None or _r0 is None:
        return
    sep = "returns" in r
    ca, cb = people_cents
    want_parts = [[ca, cb]] + ([[ca, 0], [0, cb]] if sep else [])
    for v, v0, (pa, pb), where in zip(_ss16_values(r), _ss16_values(_r0), want_parts, ("household", "return 1", "return 2")):
        ss14eq("%s %s credit keys" % (nm, where), [v[k] for k in SS_KEYS], [ss_rule(pa + pb), ss_rule(pa), ss_rule(pb)])
        ss14eq("%s %s fed_balance" % (nm, where), v["fed_balance"], ss_rule(100 * v0["fed_balance"] - (pa + pb)))
        ss14eq("%s %s finite" % (nm, where), _ss16_finite([v[k] for k in SS_KEYS + ("fed_balance",)]), True)
        SS16_RESULTS.append((nm, where, [v[k] for k in SS_KEYS + ("fed_balance",)]))
    ss14eq(nm + " every value finite", _ss16_finite(_ss16_values(r)), True)
    ss14eq(nm + " JSON round trip", json.loads(json.dumps(r["values"])), r["values"])
    ss14eq(nm + " JSON strict (no Infinity, no NaN)", isinstance(json.dumps(_ss16_values(r), allow_nan=False), str), True)
    # the helper with pay stub entries: no exception, finite or exact values, F from the Cents of the reported double
    xp = copy.deepcopy(inp)
    for sp in xp["spouses"]:
        sp["paystub"] = copy.deepcopy(_SS16_STUB)
    rp, errp = _ss16_run(xp)
    ss14eq(nm + " helper no exception", errp, None)
    if rp is None:
        return
    ss14eq(nm + " helper present", "withholdingPlan" in rp, True)
    ss14eq(nm + " helper finite", _ss16_finite(rp["withholdingPlan"]), True)
    for vv, plan in zip(_ss16_values(rp)[1:] if sep else _ss16_values(rp), rp["withholdingPlan"]["returns"]):
        F = _ss16_entry_cents(vv["fed_excess_ss_credit"]) // 100
        ss14eq(nm + " helper tax = T - floor(Cents(reported) / 100)", plan["fed"]["tax"],
               vv["fed_total_tax"] - vv["fed_addl_medicare_withheld"] - F)


for _y in (2025, 2026):
    _M = SS_M[_y]
    for _e in (1e306, 1e307, _SS_MAXD):
        _c = _ss16_entry_cents(_e) - _M
        _x = ss_inp(_y, "single", [ssp(salary=200000, e=_e)])
        _ss16_check("SSX SS14 %d single %r" % (_y, _e), _x, [_c, 0])
        ss_inv("SS14 %d single %r" % (_y, _e), _x)
        _x = ss_inp(_y, "separate", [ssp(salary=200000, e=_e), ssp("NY", 90000, e=13299.55)])
        _ss16_check("SSX SS14 %d separate %r" % (_y, _e), _x, [_c, _ss16_entry_cents(13299.55) - _M])
        ss_inv("SS14 %d separate %r" % (_y, _e), _x)
    # SS 16: sums past the largest double saturate
    _c = _ss16_entry_cents(_SS_MAXD) - _M
    _x = ss_inp(_y, "joint", [ssp(salary=200000, e=_SS_MAXD), ssp(e=_SS_MAXD)])
    _ss16_check("SSX SS16 %d joint both largest" % _y, _x, [_c, _c])
    ss_inv("SS16 %d joint both largest" % _y, _x)
    _x = ss_inp(_y, "separate", [ssp(salary=200000, e=_SS_MAXD), ssp(e=_SS_MAXD)])
    _ss16_check("SSX SS16 %d separate both largest" % _y, _x, [_c, _c])
    ss_inv("SS16 %d separate both largest" % _y, _x)
    _x = ss_inp(_y, "single", [ssp(salary=200000, e=_SS_MAXD, withheld={"fed": _SS_MAXD})])
    _ss16_check("SSX SS16 %d single largest plus largest withholding" % _y, _x, [_c, 0])
    ss_inv("SS16 %d single largest plus largest withholding" % _y, _x)

# the reporting helper itself
_cmax = int(_SS_MAXD) * 100
for _c in (10 ** 309 + 7, -(10 ** 309) - 7, 10 ** 310 + 50, _cmax - 63, -_cmax + 49, _cmax + 1, -_cmax - 1, _cmax + 37,
           (int(_SS_MAXD) + 2 ** 970) * 100, -(int(_SS_MAXD) + 2 ** 970) * 100, 10 ** 320, -(10 ** 320), 10 ** 320 + 1,
           _cmax, -_cmax, 2 ** 53 * 100, -(2 ** 53) * 100, (2 ** 53 + 1) * 100, (2 ** 53 + 3) * 100, 2 ** 53 + 1, 2 ** 60 + 3,
           2 ** 1000 + 1, 10 ** 20 * 100, 0, 100, -29994, 7):
    _got = ref._ss_report(_c)
    ss14eq("SSX SS16 report %d" % _c, _got, ss_rule(_c))
    ss14eq("SSX SS16 report %d finite" % _c, _ss16_finite(_got), True)
ss14eq("SSX SS16 report saturates", [ref._ss_report(10 ** 320), ref._ss_report(-(10 ** 320)), ref._ss_report(_cmax + 1)],
       [_SS_MAXD, -_SS_MAXD, _SS_MAXD])
ss14eq("SSX SS14 whole above 2^53 is the double", [ref._ss_report((2 ** 53 + 1) * 100), ref._ss_report(10 ** 22)],
       [float(2 ** 53), 1e20])
ss14eq("SSX SS14 whole at 2^53 stays an int", ref._ss_report(2 ** 53 * 100), 2 ** 53)
# stage: credit and balance past the largest double
_v = dict(fbv(10000, 10000))
ref.apply_ss_credit(2026, "single", {0: _cmax + 37 + SS_M[2026]}, _v)
ss14eq("SSX SS16 stage near max", [_v["fed_excess_ss_credit"], _v["fed_balance"]], [_SS_MAXD, -_SS_MAXD])
# below 2^53 the new rule equals the old float(c) / 100 (not whole) and the int c // 100 (whole)
_ss16_rng = _random.Random(1400016)
_ss16_ok, _ss16_n = True, 0
for _k in range(2500):
    _c = _ss16_rng.choice([_ss16_rng.randrange(-2 ** 53 + 1, 2 ** 53), _ss16_rng.randrange(-10 ** 6, 10 ** 6),
                           _ss16_rng.randrange(2 ** 52, 2 ** 53)])
    _ss16_n += 1
    if _c % 100 == 0:
        _ss16_ok &= ss_same(ref._ss_report(_c), _c // 100)
    else:
        _ss16_ok &= ss_same(ref._ss_report(_c), float(_c) / 100) and ss_same(ss_rule(_c), float(_c) / 100)
check("SSX SS14 sweep below 2^53 (%d amounts) equals the old rule" % _ss16_n, _ss16_ok, True)
check("SSX SS14 sweep size", _ss16_n >= 2000, True)
if os.environ.get("SS16_SHOW"):
    for _row in SS16_RESULTS:
        print("SS16", _row)


# =====================================================================================================================
# spec 18: tax year 2027 (18.10 figures, 18.10.11 year check, 18.13 invariants, 18.14 worked cases 0 to 9, R1 to R7).
# Every expected number is copied from spec 18.14 (hand-worked there); none is read back from ref.py.
# =====================================================================================================================
check("Y27 18.10.10 provisionalItems exact list", ref.PARAMS[2027]["provisionalItems"] == [
    "Federal tax table: where it stops ($100,000 of taxable income)",
    "Federal limit on itemized deductions at the highest incomes: the worksheet rate (5.4%)",
    "Federal earned income credit table: the $50 steps",
    "Federal state and local tax deduction for married couples filing separately: how its limit is halved",
    "New York tax table: where it stops ($65,000 of taxable income) and how its rows are figured",
    "New York itemized deductions at higher incomes: the income limits and rates",
    "New York charitable gifts: the option to apply the federal 0.5% floor",
    "New York credit for tax paid to New Jersey: decimal places of the income share",
    "New York household credit",
    "New York City tax table: where it stops ($65,000 of taxable income) and its rows",
    "New York City school tax credit",
    "New York City earned income credit",
    "New York City child care credit table",
    "New York City income tax elimination credit: income limits, investment income limit and phase-out",
    "New York City household credit",
    "New Jersey tax table: where it stops ($100,000 of taxable income) and its $50 rows",
    "New Jersey decimal places: credit for tax paid to other states, and the nonresident income share",
    "New Jersey no-tax income limits, property tax deduction and credit amounts, and who can take the child tax credit",
    "Penalty-free amounts: the 2027 penalty forms are not published (New York 90% and $300 per tax, New Jersey 80% and $400)",
    "New York's last 2027 estimated payment date (no date is shown until it is published)",
    "Form W-4 for 2027 is a draft",
    "IT-2104-I instructions PDF for 2027 not published; the 2027 form and its web instructions are used",
    "New Jersey withholding tables for 2027 not published; the tables in use since October 1, 2020 are used",
    "Form W-4 for 2027, Step 3: the amounts per child and per other dependent and the income limit are from the draft form",
    "Form NJ-W4 wage chart for 2027 not published; the chart on the 1-21 form is used"], True)
check("Y27 18.10.10 provisionalItems count 25 (spec 20.7, 21.3.1, 21.3.5)", len(ref.PARAMS[2027]["provisionalItems"]), 25)
# 21.3.2 PARAMS[year].paycheck.fed.w4Step3, cents, values copied from the spec table (research 37 Q1, Q2)
for _y, _pc in ((2026, 220000), (2027, 230000)):
    checkeq("21.3.2 w4Step3 %d" % _y, ref.PARAMS[_y]["paycheck"]["fed"]["w4Step3"], {
        "perChild": _pc, "perOtherDependent": 50000, "childAgeLimit": 17,
        "incomeLimit": {"joint": 40000000, "single": 20000000, "hoh": 20000000, "separate": 20000000}})
check("21.3.2 no w4Step3 group without paycheck tables (2025)", "paycheck" in ref.PARAMS[2025], False)
check("Y27 18.10.10 no provisionalItems on 2025 or 2026",
      any("provisionalItems" in ref.PARAMS[y] for y in (2025, 2026)), False)
# 18.10.3: ssMaxTax = ssBase x 6.2% to the cent (192,300 x 0.062 = 11,922.60)
check("Y27 18.10.3 ssMaxTax", ref.PARAMS[2027]["ss_max_tax"], D("11922.60"))
check("Y27 18.10.3 ssMaxTax = ssBase x 6.2%", ref.PARAMS[2027]["ss_base"] * D("0.062"), ref.PARAMS[2027]["ss_max_tax"])
check("Y27 18.10.3 ssMaxTax in cents", ref.ss_max_cents(2027), 1192260)
# 18.10.7 withholding: Table 3 counts, N <= M, safe-harbour figures (provisional), due dates (New York null)
_W27 = ref.WITHHOLDING[2027]
checkeq("Y27 18.10.7 periodsPerYear", _W27["periodsPerYear"], {"weekly": 52, "biweekly": 26, "semimonthly": 24, "monthly": 12})
checkeq("Y27 18.10.7 maxChecksLeft", _W27["maxChecksLeft"], {"weekly": 53, "biweekly": 27, "semimonthly": 24, "monthly": 12})
check("Y27 18.10.7 N <= M every frequency", all(_W27["periodsPerYear"][f] <= _W27["maxChecksLeft"][f] for f in ref.WH_FREQS), True)
checkeq("Y27 18.10.7 penalty figures and dates",
        [_W27[k] for k in ("safeHarbourProvisional", "fedSafeHarbourPercent", "fedNoPenaltyBelow", "fedLastDueDate",
                           "nySafeHarbourPercent", "nyNoPenaltyBelowPerTax", "nyLastDueDate", "njSafeHarbourPercent",
                           "njNoPenaltyBelow", "njLastDueDate")],
        [True, 90, 1000, "2028-01-18", 90, 300, None, 80, 400, "2028-01-18"])
# 18.10.8: the three New York provisional flags
check("Y27 18.10.8 nyc and yonkers provisional", [ref.NYC[2027]["provisional"], ref.YONKERS[2027]["provisional"]] == [True, True], True)


def y27(status, home, spouses, deps=(), **kw):
    """A 2027 household; spouses: dicts as the input takes them."""
    inp = {"year": 2027, "filingStatus": status, "home": home, "spouses": spouses,
           "dependents": [{"age": a} for a in deps]}
    inp.update(kw)
    y27.last = inp
    return ref.compute(inp)


def y27stub(freq, n, pay, shown, per_check, before=None):
    """spec 18.5 stub: checksLeft = N, withheldToDate 0 for every shown tax, the latest-paycheck amounts."""
    s = {"frequency": freq, "checksLeft": n, "payPerCheck": pay, "withheldToDate": {j: 0 for j in shown},
         "withheldPerCheck": per_check}
    if before is not None:
        s["checksBeforeChange"] = before
    return s


def y27pay(name, vals, side, want_cents):
    """Payroll whole dollars = the spec's cent amounts rounded half up (section 11). want: ss, medicare, then state keys."""
    for k, c in want_cents.items():
        check("%s payroll %s_%s" % (name, k, side), vals["%s_%s" % (k, side)], R0(c))


Y27_NJ_FED = ("fed", "nj")
Y27_NY_AT_NJ = ("fed", "ny", "nj")
Y27_RUNS = {}         # name -> (input, result) for the 18.13 invariant checks at the end

# ---------------- case 0 (page step): the current-year call X for Y = 2026 is INCOMPLETE with PW8 for Spouse 2
_x0 = ref.compute({"year": 2026, "filingStatus": "joint", "home": "NJ",
                   "dependents": [{"age": 9}, {"age": 9}],
                   "spouses": [{"workState": "NY", "salary": 104000, "withheld": {"fed": 15000}, "socialSecurityWithheld": 7000,
                                "paystub": {"frequency": "biweekly", "checksLeft": 1, "payPerCheck": 4000,
                                            "withheldToDate": {"fed": 12500}, "withheldPerCheck": {"fed": 500, "ny": 220}}},
                               {"workState": "NJ", "salary": 72000}]})
wp_empty("Y27 case 0 X return", _x0["withholdingPlan"]["returns"][0], "INCOMPLETE", [0, 1])
wp_warn("Y27 case 0 X", _x0["withholdingPlan"],
        ["Spouse 2 works but has no pay stub entries; the withholding plan for this return is incomplete."])

# ---------------- case 1: single, NJ home, New Jersey job
_c27 = y27("single", "NJ", [{"workState": "NJ", "salary": 78000,
                              "paystub": y27stub("biweekly", 26, 3000, Y27_NJ_FED, {"fed": 250, "nj": 80})}])
Y27_RUNS["case 1"] = (y27.last, _c27)
checkeq("Y27 case 1 lines", V(_c27, "fed_agi", "fed_taxable_income", "fed_regular_tax", "fed_amt", "fed_total_tax",
                              "fed_salt_deduction", "nj_taxable_income", "nj_total_tax"),
        (78000, 61400, 8055, 0, 8055, 3352, 77000, 2780))
y27pay("Y27 case 1", _c27["values"], "a", {"ss": "4836.00", "medicare": "1131.00", "nj_ui": "197.20", "nj_tdi": "187.20",
                                           "nj_fli": "187.20"})
wp_return("Y27 case 1", _c27["withholdingPlan"]["returns"][0], [0], [26], {
    "fed": ("INCREASE", "NONE", 8055, 6500, 1555, 1560, 0, None, -5, [("W4_STEP4C", 1555, 26, 60, 0, 0)]),
    "nj": ("INCREASE", "NONE", 2780, 2080, 700, 702, 0, None, -2, [("NJW4_LINE5", 700, 26, 27, 0, 0)])},
    (556, 0, 144, True))
wp_warn("Y27 case 1", _c27["withholdingPlan"], [])

# ---------------- case 2: joint, NJ home, two jobs in two states (case 0's X')
_c27 = y27("joint", "NJ", [
    {"workState": "NY", "salary": 104000, "paystub": y27stub("biweekly", 26, 4000, Y27_NY_AT_NJ, {"fed": 500, "ny": 220})},
    {"workState": "NJ", "salary": 72000, "paystub": y27stub("semimonthly", 24, 3000, Y27_NJ_FED, {"fed": 300, "nj": 90}, 1)}],
    deps=(9, 9))
Y27_RUNS["case 2"] = (y27.last, _c27)
checkeq("Y27 case 2 lines", V(_c27, "fed_agi", "fed_taxable_income", "fed_regular_tax", "fed_amt", "fed_ctc_nonrefundable",
                              "fed_total_tax", "fed_salt_deduction", "ny_taxable_income", "ny_income_pct", "ny_escc",
                              "ny_tax", "nj_taxable_income", "nj_tax_before_credits", "nj_coj_credit", "nj_total_tax"),
        (176000, 142800, 20499, 0, 4600, 15899, 8774, 157950, D("0.5909"), 0, 4946, 171000, 6850, 4048, 2802))
y27pay("Y27 case 2", _c27["values"], "a", {"ss": "6448.00", "medicare": "1508.00", "ny_sdi": "31.20", "ny_pfl": "451.81"})
y27pay("Y27 case 2", _c27["values"], "b", {"ss": "4464.00", "medicare": "1044.00", "nj_ui": "197.20", "nj_tdi": "172.80",
                                           "nj_fli": "172.80"})
wp_return("Y27 case 2", _c27["withholdingPlan"]["returns"][0], [0, 1], [26, 23], {
    "fed": ("DECREASE_STEP3", "NONE", 15899, 20200, -4301, 0, 0, None, -1,
            [("W4_STEP3", 2541, 26, 0, 2541, 0), ("W4_STEP3", 1760, 23, 0, 1836, 0)]),
    "ny": ("OVER_WITHHELD", "NONE", 4946, 5720, -774, 0, 0, None, -774, [("NONE", 774, 26, 0, 0, 29), ("NONE", 0, 23, 0, 0, 0)]),
    "nj": ("INCREASE", "NONE", 2802, 2160, 642, 644, 0, None, -2, [("NONE", 0, 26, 0, 0, 0), ("NJW4_LINE5", 642, 23, 28, 0, 0)])},
    (0, 0, 82, True))
wp_warn("Y27 case 2", _c27["withholdingPlan"], [])

# ---------------- case 3: married filing separately, New York State home, Spouse 1 NY, Spouse 2 NJ
_c27 = y27("separate", "NY", [
    {"workState": "NY", "salary": 72000, "paystub": y27stub("monthly", 12, 6000, ("fed", "ny"), {"fed": 500, "ny": 300})},
    {"workState": "NJ", "salary": 78000, "paystub": y27stub("weekly", 52, 1500, Y27_NY_AT_NJ, {"fed": 150, "nj": 40}, 2)}])
Y27_RUNS["case 3"] = (y27.last, _c27)
checkeq("Y27 case 3 A lines", tuple(rv(_c27, 0)[k] for k in ("ny_taxable_income", "ny_tax", "fed_taxable_income",
                                                              "fed_total_tax", "nj_total_tax")), (64000, 3229, 55400, 6735, 0))
y27pay("Y27 case 3 A", rv(_c27, 0), "a", {"ss": "4464.00", "medicare": "1044.00", "ny_sdi": "31.20", "ny_pfl": "325.44"})
checkeq("Y27 case 3 B lines", tuple(rv(_c27, 1)[k] for k in ("nj_taxable_income", "nj_total_tax", "nj_nr_income_pct",
                                                              "ny_taxable_income", "ny_resident_credit", "ny_tax",
                                                              "fed_taxable_income", "fed_total_tax")),
        (77000, 2780, D("1.0000"), 70000, 2780, 765, 61400, 8055))
y27pay("Y27 case 3 B", rv(_c27, 1), "b", {"ss": "4836.00", "medicare": "1131.00", "nj_ui": "197.20", "nj_tdi": "187.20",
                                          "nj_fli": "187.20"})
checkeq("Y27 case 3 pair choice", _c27["detail"]["pairChoice"], {"federal": "standard", "ny": "standard"})
wp_return("Y27 case 3 return A", _c27["withholdingPlan"]["returns"][0], [0], [12], {
    "fed": ("INCREASE", "NONE", 6735, 6000, 735, 744, 0, None, -9, [("W4_STEP4C", 735, 12, 62, 0, 0)]),
    "ny": ("OVER_WITHHELD", "NONE", 3229, 3600, -371, 0, 0, None, -371, [("NONE", 371, 12, 0, 0, 30)])},
    (0, 0, 0, True))
wp_return("Y27 case 3 return B", _c27["withholdingPlan"]["returns"][1], [1], [50], {
    "fed": ("INCREASE", "NONE", 8055, 7800, 255, 300, 0, None, -45, [("W4_STEP4C", 255, 50, 6, 0, 0)]),
    "nj": ("INCREASE", "NONE", 2780, 2080, 700, 700, 0, None, 0, [("NJW4_LINE5", 700, 50, 14, 0, 0)]),
    "ny": ("PAY_DIRECTLY_NO_LINE", "OUT_OF_STATE_EMPLOYER", 765, 0, 765, 0, 765, None, 0, [("NONE", 0, 50, 0, 0, 0)])},
    (0, 466, 144, True))
wp_warn("Y27 case 3", _c27["withholdingPlan"], [])
# extraShareA has no effect on separate returns (16.11 invariant 12)
_c27s = y27("separate", "NY", [
    {"workState": "NY", "salary": 72000, "paystub": y27stub("monthly", 12, 6000, ("fed", "ny"), {"fed": 500, "ny": 300})},
    {"workState": "NJ", "salary": 78000, "paystub": y27stub("weekly", 52, 1500, Y27_NY_AT_NJ, {"fed": 150, "nj": 40}, 2)}],
    withholdingPlan={"extraShareA": 0.3})
checkeq("Y27 case 3 extraShareA no effect", _c27s["withholdingPlan"], _c27["withholdingPlan"])

# ---------------- case 4: single, New York City home, New York job
_c27 = y27("single", "NYC", [{"workState": "NY", "salary": 120000,
                               "paystub": y27stub("semimonthly", 24, 5000, ("fed", "ny", "nyc"),
                                                  {"fed": 600, "ny": 260, "nyc": 180})}])
Y27_RUNS["case 4"] = (y27.last, _c27)
checkeq("Y27 case 4 lines", V(_c27, "ny_taxable_income", "ny_tax", "nyc_tax_before_credits", "nyc_school_credit", "nyc_tax",
                              "fed_taxable_income", "fed_regular_tax", "fed_amt", "fed_total_tax", "fed_salt_deduction"),
        (112000, 6069, 4216, 63 + 249, 3904, 103400, 17290, 0, 17290, 10456))
y27pay("Y27 case 4", _c27["values"], "a", {"ss": "7440.00", "medicare": "1740.00", "ny_sdi": "31.20", "ny_pfl": "451.81"})
wp_return("Y27 case 4", _c27["withholdingPlan"]["returns"][0], [0], [24], {
    "fed": ("INCREASE", "NONE", 17290, 14400, 2890, 2904, 0, None, -14, [("W4_STEP4C", 2890, 24, 121, 0, 0)]),
    "ny": ("OVER_WITHHELD", "NONE", 6069, 6240, -171, 0, 0, None, -171, [("NONE", 171, 24, 0, 0, 7)]),
    "nyc": ("OVER_WITHHELD", "NONE", 3904, 4320, -416, 0, 0, None, -416, [("NONE", 416, 24, 0, 0, 17)])},
    (1161, 0, 0, True))
wp_warn("Y27 case 4", _c27["withholdingPlan"], [])

# ---------------- case 5: nothing withheld on the latest paycheck; 5b: federal latest-paycheck box blank
for _nm, _pc in (("case 5", {"fed": 0, "ny": 0}), ("case 5b", {"ny": 0})):
    _c27 = y27("single", "NJ", [{"workState": "NY", "salary": 48000,
                                  "paystub": y27stub("monthly", 12, 4000, Y27_NY_AT_NJ, _pc)}], interest=4000)
    Y27_RUNS[_nm] = (y27.last, _c27)
    checkeq("Y27 %s lines" % _nm, V(_c27, "fed_agi", "fed_taxable_income", "fed_total_tax", "ny_taxable_income",
                                    "ny_income_pct", "ny_tax", "nj_taxable_income", "nj_tax_before_credits",
                                    "nj_coj_credit", "nj_total_tax"),
            (52000, 35400, 3995, 44000, D("0.9231"), 2002, 51000, 1327, 1225, 102))
    y27pay("Y27 " + _nm, _c27["values"], "a", {"ss": "2976.00", "medicare": "696.00", "ny_sdi": "31.20", "ny_pfl": "216.96"})
    _fed5 = ("INCREASE", "NONE", 3995, 0, 3995, 3996, 0, None, -1, [("W4_STEP4C", 3995, 12, 333, 0, 0)])
    if _nm == "case 5b":
        _fed5 = ("MISSING_INPUT", "NONE", 3995, None, None, 0, 0, None, None, [("NONE", 0, 12, 0, 0, 0)])
    wp_return("Y27 " + _nm, _c27["withholdingPlan"]["returns"][0], [0], [12], {
        "fed": _fed5,
        "ny": ("INCREASE", "NONE", 2002, 0, 2002, 2004, 0, None, -2, [("IT2104_LINE3", 2002, 12, 167, 0, 0)]),
        "nj": ("PAY_DIRECTLY_NO_LINE", "OUT_OF_STATE_EMPLOYER", 102, 0, 102, 0, 102, "2028-01-18", 0, [("NONE", 0, 12, 0, 0, 0)])},
        (None if _nm == "case 5b" else 2996, 1703, 0, True))
    wp_warn("Y27 " + _nm, _c27["withholdingPlan"],
            ["Spouse 1 federal withheld so far and withheld per paycheck are both needed."] if _nm == "case 5b" else [])

# ---------------- case 6: already taking out too much; 6b: capped by the share choice
_c27 = y27("single", "NJ", [{"workState": "NJ", "salary": 91000,
                              "paystub": y27stub("biweekly", 26, 3500, Y27_NJ_FED, {"fed": 500, "nj": 160})}])
Y27_RUNS["case 6"] = (y27.last, _c27)
checkeq("Y27 case 6 lines", V(_c27, "fed_taxable_income", "fed_total_tax", "nj_taxable_income", "nj_total_tax"),
        (74400, 10915, 90000, 3608))
y27pay("Y27 case 6", _c27["values"], "a", {"ss": "5642.00", "medicare": "1319.50", "nj_ui": "197.20", "nj_tdi": "218.40",
                                           "nj_fli": "218.40"})
wp_return("Y27 case 6", _c27["withholdingPlan"]["returns"][0], [0], [26], {
    "fed": ("DECREASE_STEP3", "NONE", 10915, 13000, -2085, 0, 0, None, 0, [("W4_STEP3", 2085, 26, 0, 2085, 0)]),
    "nj": ("OVER_WITHHELD", "NONE", 3608, 4160, -552, 0, 0, None, -552, [("NONE", 552, 26, 0, 0, 21)])},
    (0, 0, 0, True))
wp_warn("Y27 case 6", _c27["withholdingPlan"], [])
_c27 = y27("joint", "NJ", [
    {"workState": "NJ", "salary": 52000, "paystub": y27stub("biweekly", 26, 2000, Y27_NJ_FED, {"fed": 20, "nj": 40})},
    {"workState": "NJ", "salary": 104000, "paystub": y27stub("biweekly", 26, 4000, Y27_NJ_FED, {"fed": 800, "nj": 180})}],
    withholdingPlan={"extraShareA": 1})
Y27_RUNS["case 6b"] = (y27.last, _c27)
checkeq("Y27 case 6b lines", V(_c27, "fed_taxable_income", "fed_total_tax", "nj_taxable_income", "nj_total_tax"),
        (122800, 16099, 154000, 5767))
y27pay("Y27 case 6b", _c27["values"], "a", {"ss": "3224.00", "medicare": "754.00", "nj_ui": "197.20", "nj_tdi": "124.80",
                                            "nj_fli": "124.80"})
y27pay("Y27 case 6b", _c27["values"], "b", {"ss": "6448.00", "medicare": "1508.00", "nj_ui": "197.20", "nj_tdi": "249.60",
                                            "nj_fli": "249.60"})
wp_return("Y27 case 6b", _c27["withholdingPlan"]["returns"][0], [0, 1], [26, 26], {
    "fed": ("DECREASE_STEP3_CAPPED", "NONE", 16099, 21320, -5221, 0, 0, None, -4701,
            [("W4_STEP3", 5221, 26, 0, 520, 0), ("NONE", 0, 26, 0, 0, 0)]),
    "nj": ("INCREASE", "NONE", 5767, 5720, 47, 52, 0, None, -5, [("NJW4_LINE5", 47, 26, 2, 0, 0), ("NONE", 0, 26, 0, 0, 0)])},
    (0, 0, 0, True))
wp_warn("Y27 case 6b", _c27["withholdingPlan"], [])

# ---------------- case 7: a year with 27 paydays (the plan still counts N = 26)
_c27 = y27("single", "NJ", [{"workState": "NJ", "salary": 78000,
                              "paystub": y27stub("biweekly", 26, 3000, Y27_NJ_FED, {"fed": 300, "nj": 70})}])
Y27_RUNS["case 7"] = (y27.last, _c27)
wp_return("Y27 case 7", _c27["withholdingPlan"]["returns"][0], [0], [26], {
    "fed": ("INCREASE", "NONE", 8055, 7800, 255, 260, 0, None, -5, [("W4_STEP4C", 255, 26, 10, 0, 0)]),
    "nj": ("INCREASE", "NONE", 2780, 1820, 960, 962, 0, None, -2, [("NJW4_LINE5", 960, 26, 37, 0, 0)])},
    (0, 0, 404, True))
# what 27 paychecks give (outside both builds, page note P8): a refund of one paycheck's withholding plus balance_after
check("Y27 case 7 27 paychecks fed refund", 27 * (300 + 10) - 8055, 5 + 310)
check("Y27 case 7 27 paychecks nj refund", 27 * (70 + 37) - 2780, 2 + 107)

# ---------------- case 8: a person with no job (and the hand-made stub for that person: PW1, same numbers)
for _nm, _s2 in (("case 8", {"workState": "none"}), ("case 8 PW1", {"workState": "none", "paystub": {"frequency": "weekly"}})):
    _c27 = y27("joint", "NJ", [{"workState": "NY", "salary": 130000,
                                 "paystub": y27stub("biweekly", 26, 5000, Y27_NY_AT_NJ, {"fed": 500, "ny": 250})}, _s2])
    Y27_RUNS[_nm] = (y27.last, _c27)
    checkeq("Y27 %s lines" % _nm, V(_c27, "ny_taxable_income", "ny_income_pct", "ny_tax", "nj_taxable_income",
                                    "nj_tax_before_credits", "nj_coj_credit", "nj_total_tax", "fed_taxable_income",
                                    "fed_total_tax"),
            (113950, D("1.0000"), 5855, 128000, 4297, 4297, 0, 96800, 11107))
    y27pay("Y27 " + _nm, _c27["values"], "a", {"ss": "8060.00", "medicare": "1885.00", "ny_sdi": "31.20", "ny_pfl": "451.81"})
    wp_return("Y27 " + _nm, _c27["withholdingPlan"]["returns"][0], [0, 1], [26, 0], {
        "fed": ("DECREASE_STEP3", "NONE", 11107, 13000, -1893, 0, 0, None, 0,
                [("W4_STEP3", 1893, 26, 0, 1893, 0), ("NONE", 0, 0, 0, 0, 0)]),
        "ny": ("OVER_WITHHELD", "NONE", 5855, 6500, -645, 0, 0, None, -645, [("NONE", 645, 26, 0, 0, 24), ("NONE", 0, 0, 0, 0, 0)]),
        "nj": ("BALANCED", "NONE", 0, 0, 0, 0, 0, None, 0, [("NONE", 0, 26, 0, 0, 0), ("NONE", 0, 0, 0, 0, 0)])},
        (0, 0, 0, True))
    wp_warn("Y27 " + _nm, _c27["withholdingPlan"],
            ["Spouse 2 has no job; pay stub entries ignored."] if _nm == "case 8 PW1" else [])

# ---------------- case 9: every paycheck of the year before the new form (26), and above it (30: PW5, v = 26)
for _nm, _b in (("case 9", 26), ("case 9 box 30", 30)):
    _c27 = y27("single", "NJ", [{"workState": "NJ", "salary": 78000,
                                  "paystub": y27stub("biweekly", 26, 3000, Y27_NJ_FED, {"fed": 250, "nj": 80}, _b)}])
    Y27_RUNS[_nm] = (y27.last, _c27)
    wp_return("Y27 " + _nm, _c27["withholdingPlan"]["returns"][0], [0], [0], {
        "fed": ("PAY_DIRECTLY_TOO_LATE", "TOO_LATE", 8055, 6500, 1555, 0, 1555, "2028-01-18", 0, [("NONE", 0, 0, 0, 0, 0)]),
        "nj": ("PAY_DIRECTLY_TOO_LATE", "TOO_LATE", 2780, 2080, 700, 0, 700, "2028-01-18", 0, [("NONE", 0, 0, 0, 0, 0)])},
        (556, 0, 144, True))
    wp_warn("Y27 " + _nm, _c27["withholdingPlan"],
            ["Spouse 1 paychecks before the change must be a whole number from 0 to paychecks left; set to 26."]
            if _b == 30 else [])

# ---------------- 18.13 invariants N2 to N6 on the worked cases above
for _nm, (_inp, _r) in Y27_RUNS.items():
    _W = ref.WITHHOLDING[2027]
    _st = {_i: _s.get("paystub") for _i, _s in enumerate(_inp["spouses"]) if _s.get("workState") in ("NY", "NJ")}
    _N = {_i: _W["periodsPerYear"][_p["frequency"]] for _i, _p in _st.items() if _p}
    _b = {_i: min(_p.get("checksBeforeChange") or 0, _N[_i]) for _i, _p in _st.items() if _p}
    _plan = _r["withholdingPlan"]
    check("Y27 N4 %s no PW4" % _nm, any("paychecks left must be" in _w for _w in _plan["warnings"]), False)
    for _ret in _plan["returns"]:
        _act = [_i for _i in _ret["people"] if _i in _N]
        for _j in ref.WH_TAXES:
            _pl = _ret[_j]
            if _pl["status"] == "MISSING_INPUT":
                continue
            _cents = sum(int(R0(D(str(_st[_i]["withheldPerCheck"].get(_j) or 0)) * 100)) * _N[_i] for _i in _act)
            check("Y27 N2 %s %s projection" % (_nm, _j), _pl["projected_withheld"], (_cents + 50) // 100)
            if all(_b[_i] < _N[_i] for _i in _act):
                check("Y27 N3 %s %s never too late" % (_nm, _j),
                      _pl["status"] != "PAY_DIRECTLY_TOO_LATE" and _pl["reason"] != "TOO_LATE", True)
            _whole = all(_b[_i] == 0 for _i in _act)
            _pos = [_q for _q in _pl["people"] if _q["share"] > 0]
            if _pl["status"] == "INCREASE" and _whole:
                check("Y27 N5 %s %s" % (_nm, _j), 0 <= _pl["extra_total"] - _pl["remaining"]
                      <= sum(_N[_q["spouse"]] - 1 for _q in _pos), True)
            if _pl["status"] == "DECREASE_STEP3" and _whole:
                check("Y27 N6 %s step3_add = share" % _nm, all(_q["step3_add"] == _q["share"] for _q in _pos), True)
                check("Y27 N6 %s balance_after 0" % _nm, _pl["balance_after"], 0)

# ---------------- plain 2027 returns R1 to R7 (no pay stub, no withholding entered)
_r27 = y27("single", "NJ", [{"workState": "NJ", "salary": 68625}])
checkeq("Y27 R1 lines", V(_r27, "fed_taxable_income", "fed_regular_tax", "fed_total_tax", "nj_taxable_income", "nj_total_tax"),
        (52025, 5987, 5987, 67625, 2244))
y27pay("Y27 R1", _r27["values"], "a", {"ss": "4254.75", "medicare": "995.06", "nj_ui": "197.20", "nj_tdi": "164.70",
                                       "nj_fli": "164.70"})
check("Y27 R1 no plan", "withholdingPlan" in _r27, False)

_r27 = y27("joint", "NJ", [{"workState": "NJ", "salary": 100000}, {"workState": "NJ", "salary": 37250}])
checkeq("Y27 R2 lines", V(_r27, "fed_std_deduction", "fed_taxable_income", "fed_regular_tax", "nj_taxable_income",
                          "nj_total_tax"), (33200, 104050, 11974, 135250, 4698))
y27pay("Y27 R2", _r27["values"], "a", {"ss": "6200.00", "medicare": "1450.00", "nj_ui": "197.20", "nj_tdi": "240.00",
                                       "nj_fli": "240.00"})
y27pay("Y27 R2", _r27["values"], "b", {"ss": "2309.50", "medicare": "540.13", "nj_ui": "158.31", "nj_tdi": "89.40",
                                       "nj_fli": "89.40"})

_r27 = y27("hoh", "NY", [{"workState": "NY", "salary": 94575}], deps=(9, 14))
checkeq("Y27 R3 lines", V(_r27, "fed_std_deduction", "fed_taxable_income", "fed_regular_tax", "fed_ctc_nonrefundable",
                          "fed_total_tax", "ny_taxable_income", "ny_tax_before_credits", "ny_escc", "ny_tax"),
        (24925, 69650, 7999, 4600, 3399, 81375, 4064, 686, 3378))
y27pay("Y27 R3", _r27["values"], "a", {"ss": "5863.65", "medicare": "1371.34", "ny_sdi": "31.20", "ny_pfl": "427.48"})

_r27 = y27("separate", "NJ", [{"workState": "NJ", "salary": 413425}, {"workState": "NJ", "salary": 40000}])
checkeq("Y27 R4 A lines", tuple(rv(_r27, 0)[k] for k in (
    "fed_taxable_income", "fed_regular_tax", "fed_salt_deduction", "fed_itemizes", "fed_amt", "fed_addl_medicare",
    "fed_addl_medicare_withheld", "fed_total_tax", "nj_taxable_income", "nj_total_tax")),
    (396825, 106645, 5000, False, 0, 2596, 1921, 109241, 412425, 24145))
y27pay("Y27 R4 A", rv(_r27, 0), "a", {"ss": "11922.60", "medicare": "5994.66", "nj_ui": "197.20", "nj_tdi": "425.04",
                                      "nj_fli": "425.04"})
checkeq("Y27 R4 B lines", tuple(rv(_r27, 1)[k] for k in ("fed_taxable_income", "fed_total_tax", "nj_taxable_income",
                                                          "nj_total_tax")), (23400, 2555, 39000, 683))
y27pay("Y27 R4 B", rv(_r27, 1), "b", {"ss": "2480.00", "medicare": "580.00", "nj_ui": "170.00", "nj_tdi": "96.00",
                                      "nj_fli": "96.00"})
checkeq("Y27 R4 pair choice federal", _r27["detail"]["pairChoice"]["federal"], "standard")

_r27 = y27("single", "NJ", [{"workState": "NJ", "salary": 195000}])
checkeq("Y27 R5 lines", V(_r27, "fed_taxable_income", "fed_regular_tax", "fed_amt", "fed_salt_deduction", "fed_itemizes",
                          "nj_taxable_income", "nj_total_tax"), (178400, 35175, 0, 11279, False, 194000, 10232))
y27pay("Y27 R5", _r27["values"], "a", {"ss": "11922.60", "medicare": "2827.50", "nj_ui": "197.20", "nj_tdi": "425.04",
                                       "nj_fli": "425.04"})

_r27 = y27("joint", "NJ", [{"workState": "NJ", "salary": 330000}, {"workState": "NJ", "salary": 270000}], mortgageInterest=30000)
checkeq("Y27 R6 lines", V(_r27, "nj_taxable_income", "nj_total_tax", "fed_salt_deduction", "fed_itemized_total",
                          "fed_itemizes", "fed_taxable_income", "fed_regular_tax", "fed_amt", "fed_addl_medicare",
                          "fed_addl_medicare_withheld", "fed_total_tax"),
        (598000, 36598, 13819, 43819, True, 556181, 130176, 0, 3150, 1800, 133326))
for _sd, _med in (("a", "4785.00"), ("b", "3915.00")):
    y27pay("Y27 R6", _r27["values"], _sd, {"ss": "11922.60", "medicare": _med, "nj_ui": "197.20", "nj_tdi": "425.04",
                                           "nj_fli": "425.04"})
check("Y27 R6 AMT income 556,181 + 13,819", _r27["detail"]["amti"], 570000)

_r27 = y27("joint", "NYC", [{"workState": "NY", "salary": 60000}, {"workState": "NY", "salary": 40000}])
checkeq("Y27 R7 lines", V(_r27, "fed_taxable_income", "fed_total_tax", "ny_taxable_income", "ny_tax",
                          "nyc_tax_before_credits", "nyc_school_credit", "nyc_tax"),
        (66800, 7507, 83950, 4117, 3033, 125 + 179, 2729))
y27pay("Y27 R7", _r27["values"], "a", {"ss": "3720.00", "medicare": "870.00", "ny_sdi": "31.20", "ny_pfl": "271.20"})
y27pay("Y27 R7", _r27["values"], "b", {"ss": "2480.00", "medicare": "580.00", "ny_sdi": "31.20", "ny_pfl": "180.80"})


# ---------------------------------------------------------------------------
# Spec 19.12: employer withholding per paycheck, every worked case, to the cent (all amounts in cents).
# ---------------------------------------------------------------------------
_wb = ref.paycheck_wage_base(400000, k=30000, h=10000, f=5000, s=7500)
check("19.3 example federal and New York w", (_wb["fed"], _wb["ny"]), (347500, 347500))
check("19.3 example New Jersey w", _wb["nj"], 370000)
check("19.3 example 401(k) per paycheck", ref.per_paycheck(780000, 26), 30000)
check("19.3 example HSA per paycheck", ref.per_paycheck(100000, 26), 3846)   # corrected example (Simple plan 13)

_fp = ref.fed_paycheck
check("19 F1", _fp(2027, 230769, 26, "single"), 19046)
check("19 F2", _fp(2027, 500000, 24, "joint", step3=460000, step4c=5000), 27100)
check("19 F3", _fp(2027, 1500000, 12, "joint", box=True, step4b=1000000), 243125)
check("19 F4", _fp(2026, 30000, 52, "hoh"), 0)
check("19 F5", _fp(2026, 100000, 52, "hoh", box=True, step4a=200000), 10912)
check("19 F6", _fp(2027, 4000000, 26, "single", box=True), 1380744)
check("19 F6 round to dollar", _fp(2027, 4000000, 26, "single", box=True, round_to_dollar=True), 1380700)
check("19 F7", _fp(2027, 100000, 26, "single", step3=440000, step4c=2000), 2000)
check("19 F8", _fp(2026, 230769, 26, "single"), 19308)

_ny = ref.nys_paycheck
check("19 N1", _ny(2027, 500000, 24, "single", 1)["base"], 25391)
check("19 N1b", _ny(2026, 500000, 24, "single", 1)["base"], 25850)
check("19 N2", (_ny(2027, 300000, 26, "married", 2, 1500)["base"], _ny(2027, 300000, 26, "married", 2, 1500)["total"]),
      (13236, 14736))
check("19 N3", _ny(2027, 14000, 52, "single", 0)["total"], 0)
check("19 N4", _ny(2027, 400000, 26, "single", 1, 0, 4000)["base"], 6132)
check("19 N5", _ny(2027, 4500000, 26, "single", 0)["base"], 467276)
check("19 N6", _ny(2026, 1250000, 12, "single", 3)["base"], 69265)
check("19 N7", _ny(2027, 4524795, 24, "single", 1)["base"], 469184)
check("19 N8", _ny(2027, 4175000, 26, "single", 1)["base"], 302886)
check("19 N9", _ny(2027, 4176720, 26, "single", 1)["base"], 433092)
check("19 N10", (_ny(2026, 300000, 26, "married", 2, 1500)["base"], _ny(2026, 300000, 26, "married", 2, 1500)["total"]),
      (13498, 14998))

_nc = ref.nyc_paycheck
check("19 C1", _nc(2027, 500000, 24, "single", 1)["base"], 18880)
check("19 C2", _nc(2027, 5000000, 12, "married", 3)["base"], 206873)
check("19 C3", _nc(2027, 15000, 26, "single", 0)["total"], 0)
check("19 C4", (_nc(2027, 120000, 52, "married", 2, 1000)["base"], _nc(2027, 120000, 52, "married", 2, 1000)["total"]),
      (3891, 4891))
check("19 C5 2026", _nc(2026, 300000, 26, "single", 0)["base"], 10724)
check("19 C5 2027", _nc(2027, 300000, 26, "single", 0)["base"], 10724)
check("19 C6", _nc(2027, 10000000, 12, "single", 0)["base"], 420612)

_yr = ref.yonkers_resident_paycheck
check("19 Y1", (_yr(2027, 500000, 24, "single", 1)["stateBase"], _yr(2027, 500000, 24, "single", 1)["base"]),
      (25391, 4253))
check("19 Y2", (_yr(2027, 5000000, 12, "married", 3)["stateBase"], _yr(2027, 5000000, 12, "married", 3)["base"]),
      (362201, 60669))
check("19 Y3", (_yr(2027, 14000, 52, "single", 0, 500)["base"], _yr(2027, 14000, 52, "single", 0, 500)["total"]),
      (0, 500))
check("19 Y4", (_yr(2026, 300000, 26, "single", 0)["stateBase"], _yr(2026, 300000, 26, "single", 0)["base"]),
      (14028, 2350))
check("19 Y4b", (_yr(2027, 300000, 26, "single", 0)["stateBase"], _yr(2027, 300000, 26, "single", 0)["base"]),
      (13756, 2304))
check("19 Y5", (_yr(2027, 4500000, 26, "single", 0)["stateBase"], _yr(2027, 4500000, 26, "single", 0)["base"]),
      (467276, 78269))
check("19 Y6", (_yr(2027, 250000, 26, "married", 1, 750)["stateBase"], _yr(2027, 250000, 26, "married", 1, 750)["total"]),
      (10790, 2557))
check("19 Y6 state line 3 does not enter", _ny(2027, 250000, 26, "married", 1, 1000)["base"], 10790)

_yn = ref.yonkers_nonresident_paycheck
for _yy in (2026, 2027):
    for _nm, _w, _n, _pct, _want in (("R1", 7500, 52, 10000, 0), ("R2", 20000, 52, 10000, 81), ("R3", 40000, 24, 10000, 138),
                                     ("R4", 100000, 26, 10000, 481), ("R5", 1000000, 12, 10000, 5000),
                                     ("R6", 300000, 26, 5000, 750), ("R7", 15399, 26, 10000, 0), ("R8", 15400, 26, 10000, 20)):
        check("19 %s %d" % (_nm, _yy), _yn(_w, _n, _pct, year=_yy), _want)
check("19.13 open point 5 Method 7 at 385.00", _yn(38500, 26), 154)
check("19.13 open point 5 Method 7 at 384.99", _yn(38499, 26), 135)

_nj = ref.nj_paycheck
check("19 J1", _nj(230769, 26, "A")["base"], 7795)
check("19 J2", _nj(461538, 26, "B", 2)["base"], 15916)
check("19 J3", (_nj(60000, 26, "A", 16, 1000)["base"], _nj(60000, 26, "A", 16, 1000)["total"]), (0, 1000))
check("19 J4", _nj(500000, 24, "C", 1)["base"], 19559)
check("19 J5", _nj(800000, 12, "D", 3)["base"], 28818)
check("19 J6", (_nj(150000, 52, "E", 0, 2500)["base"], _nj(150000, 52, "E", 0, 2500)["total"]), (5951, 8451))
check("19 J7", _nj(4000000, 26, "B", 2)["base"], 325342)
check("19 J8", _nj(76900, 26, "A")["base"], 1154)
check("19 J9", _nj(76901, 26, "A")["base"], 1200)
for _yy in (2026, 2027):
    check("19 J1 %d" % _yy, _nj(230769, 26, "A", year=_yy)["base"], 7795)


def _x19(w, line3=0):
    nys = ref.nys_paycheck(2027, w, 26, "single", 0, line3)
    njb = ref.nj_paycheck(w, 26, "A")["base"]
    return nys["base"], njb, ref.nj_at_new_york_employer(njb, nys["base"], nys["total"])


check("19 X1", _x19(500000), (26585, 26105, 0))
check("19 X2", _x19(826923), (48710, 48990, 280))
check("19 X3", _x19(826923, 2000), (48710, 48990, 0))


# =====================================================================================================================
# Spec 20.11: plan for next year, simple view. Every expected number is copied from the spec text; none is read back.
# Stage level (ref.plan_next_year) with the 18.14 tax values, then whole households for the same cases.
# =====================================================================================================================
NP_RUNS = []          # (name, year, status, home, people, wp, vals, plan) for the 20.10 invariants


def np_person(ws, salary, ny=None, prior_salary=None, yk=False, **pre):
    """A cleaned person for the stage; ny is the nextYear dict (priorSalary defaults to salary)."""
    p = {"workState": ws, "salary": salary, "yonkersWorker": yk, "k401": 0, "healthPremiums": 0, "healthFsa": 0,
         "hsa": 0, "dcfsa": 0, "nextYear": None}
    p.update(pre)
    if ny is not None:
        ny = copy.deepcopy(ny)
        ny.setdefault("priorSalary", salary if prior_salary is None else prior_salary)
        p["nextYear"] = ny
    return p


def np_vals(fed=0, ny=0, nyc=0, yonkers=0, nj=0):
    return {"fed_total_tax": fed, "fed_addl_medicare_withheld": 0, "ny_tax": ny, "nyc_tax": nyc, "yonkers_tax": yonkers,
            "nj_total_tax": nj}


def np_run(name, status, home, people, vals, wp=None, year=2027):
    if len(people) == 1:
        people = people + [np_person("none", 0)]
    vals = vals if isinstance(vals, list) else [vals]
    plan = ref.plan_next_year(year, status, home, people, wp, vals)
    NP_RUNS.append((name, year, status, home, people, wp, vals, plan))
    return plan


def np_tax(name, plan, r, j, **want):
    t = plan["returns"][r][j]
    for k, v in want.items():
        checkeq("20.11 %s %s %s" % (name, j, k), t[k], v)


def np_field(name, plan, r, j, i, **want):
    fl = [f for f in plan["returns"][r][j]["people"] if f["spouse"] == i][0]
    for k, v in want.items():
        checkeq("20.11 %s %s spouse %d %s" % (name, j, i, k), fl[k], v)


def np_head(name, plan, **want):
    for k, v in want.items():
        checkeq("20.11 %s headline %s" % (name, k), plan["headline"][k], v)


def np_na(name, plan, r, *js):
    for j in js:
        t = plan["returns"][r][j]
        checkeq("20.11 %s %s NOT_APPLICABLE" % (name, j),
                (t["status"], t["route"], t["exactBlockedBy"], t["simpleBlockedBy"], t["projected"], t["balance"],
                 t["balanceAfter"], [f["line"] for f in t["people"]]),
                ("NOT_APPLICABLE", "NONE", None, None, None, None, None, ["NONE"] * len(t["people"])))


C1_PRIOR = {"fed": 6500, "nj": 2080}
W4S = {"status": "single"}

# ---------------- case 1: simple route, increase
_p = np_run("case 1", "single", "NJ", [np_person("NJ", 78000, {"priorWithheld": C1_PRIOR, "paychecks": 26})],
            np_vals(fed=8055, nj=2780))
np_tax("case 1", _p, 0, "fed", status="INCREASE", route="SIMPLE", exactBlockedBy="FORMS_MISSING", exactBlockedSpouse=0,
       simpleBlockedBy=None, projected=6500, balance=1555, balanceAfter=-5, tolerance=25, readingGap=0)
np_field("case 1", _p, 0, "fed", 0, line="W4_STEP4C", add=60, share=1555, paychecks=26, current=None, write=None)
np_tax("case 1", _p, 0, "nj", status="INCREASE", route="SIMPLE", projected=2080, balance=700, balanceAfter=-2)
np_field("case 1", _p, 0, "nj", 0, line="NJW4_LINE5", add=27)
np_na("case 1", _p, 0, "ny", "nyc", "yonkers")
np_head("case 1", _p, kind="OWE", owe=2255, back=0, after="EVEN", afterBack=0)
checkeq("20.11 case 1 persons", _p["persons"], [{"payChanged": False, "paychecks": 26, "tableN": 26}, None])
checkeq("20.11 case 1 warnings", _p["warnings"], [])

# ---------------- case 2: simple route, refund
_p = np_run("case 2", "single", "NJ", [np_person("NJ", 91000, {"priorWithheld": {"fed": 13000, "nj": 4160},
                                                               "paychecks": 26})], np_vals(fed=10915, nj=3608))
np_tax("case 2", _p, 0, "fed", status="OVER_WITHHELD", reason="SIMPLE_VIEW", route="SIMPLE", balance=-2085,
       balanceAfter=-2085)
np_tax("case 2", _p, 0, "nj", status="OVER_WITHHELD", reason="SIMPLE_VIEW", balance=-552, balanceAfter=-552)
np_field("case 2", _p, 0, "fed", 0, line="NONE", share=0, add=0)
np_head("case 2", _p, kind="REFUND", owe=0, back=2637, after="REFUND", afterBack=2637)

# ---------------- case 3: exact route, Form W-4 and IT-2104; New Jersey not taken out; 3b "yes"
C3_NY = {"priorWithheld": {"fed": 3600, "ny": 1900, "nj": 0}, "paychecks": 12, "w4": W4S,
         "it2104": {"status": "single"}, "otherStateTax": "no"}
_p = np_run("case 3", "single", "NJ", [np_person("NY", 48000, C3_NY)], np_vals(fed=3995, ny=2002, nj=102))
np_tax("case 3", _p, 0, "fed", status="INCREASE", route="EXACT", exactBlockedBy=None, projected=3512, balance=483,
       balanceAfter=-9, readingGap=4, tolerance=11)
np_field("case 3", _p, 0, "fed", 0, line="W4_STEP4C", current=0, write=4100, add=0, share=483)
np_tax("case 3", _p, 0, "ny", status="INCREASE", route="EXACT", projected=1987, balance=15, balanceAfter=-9)
np_field("case 3", _p, 0, "ny", 0, line="IT2104_LINE3", current=0, write=200)
np_tax("case 3", _p, 0, "nj", status="PAY_DIRECTLY", reason="OUT_OF_STATE_EMPLOYER", route="EXACT", projected=0,
       balance=102, directPayment=102, dueDate="2028-01-18", balanceAfter=0)
np_head("case 3", _p, kind="OWE", owe=600, after="EVEN")
_c3b = copy.deepcopy(C3_NY)
_c3b.update(otherStateTax="yes", priorWithheld={"fed": 3600, "ny": 1900, "nj": 60})
_p = np_run("case 3b", "single", "NJ", [np_person("NY", 48000, _c3b)], np_vals(fed=3995, ny=2002, nj=102))
np_tax("case 3b", _p, 0, "nj", exactBlockedBy="OTHER_STATE_TAX_TAKEN_OUT", exactBlockedSpouse=0, route="SIMPLE",
       projected=60, balance=42, status="PAY_DIRECTLY", reason="OUT_OF_STATE_EMPLOYER", directPayment=42)
np_tax("case 3b", _p, 0, "fed", status="INCREASE", route="EXACT", projected=3512, balance=483, balanceAfter=-9)
np_tax("case 3b", _p, 0, "ny", status="INCREASE", route="EXACT", projected=1987, balance=15, balanceAfter=-9)

# ---------------- case 4: exact route, decrease on Form W-4 and NJ-W4
_p = np_run("case 4", "single", "NJ", [np_person("NJ", 91000, {"paychecks": 26, "w4": {"status": "single", "step4c": 100},
                                                              "njw4": {"filingBox": 1, "line5": 30}})],
            np_vals(fed=10915, nj=3608))
np_tax("case 4", _p, 0, "fed", status="DECREASE", route="EXACT", projected=13510, balance=-2595, balanceAfter=-21,
       tolerance=25, readingGap=11)
np_field("case 4", _p, 0, "fed", 0, line="W4_STEP4C", current=10000, write=100)
np_tax("case 4", _p, 0, "nj", status="DECREASE", projected=4837, balance=-1229, balanceAfter=-449)
np_field("case 4", _p, 0, "nj", 0, line="NJW4_LINE5", current=3000, write=0)
np_head("case 4", _p, kind="REFUND", back=3824, after="REFUND", afterBack=449)

# ---------------- case 5: a raise with no forms (paychecks blank, then 26)
for _nm, _pc, _code in (("case 5", None, "PAYCHECKS_MISSING"), ("case 5 paychecks 26", 26, "FORMS_MISSING")):
    _ny = {"priorWithheld": C1_PRIOR}
    if _pc is not None:
        _ny["paychecks"] = _pc
    _p = np_run(_nm, "single", "NJ", [np_person("NJ", 91000, _ny, prior_salary=78000)], np_vals(fed=10915, nj=3608))
    for _j in ("fed", "nj"):
        np_tax(_nm, _p, 0, _j, status="NO_PLAN", route="NONE", exactBlockedBy=_code, exactBlockedSpouse=0,
               simpleBlockedBy="PAY_CHANGED", projected=None, balance=None, balanceAfter=None)
    np_head(_nm, _p, kind="INCOMPLETE", owe=0, back=0, after=None, afterBack=0)
    checkeq("20.11 %s payChanged" % _nm, _p["persons"][0]["payChanged"], True)

# ---------------- case 6: the raise with forms
C6_NY = {"priorWithheld": C1_PRIOR, "paychecks": 26, "w4": W4S, "njw4": {"filingBox": 1}}
_p = np_run("case 6", "single", "NJ", [np_person("NJ", 91000, C6_NY, prior_salary=78000)], np_vals(fed=10915, nj=3608))
np_tax("case 6", _p, 0, "fed", status="INCREASE", route="EXACT", projected=10910, balance=5, balanceAfter=-21,
       readingGap=11)
np_field("case 6", _p, 0, "fed", 0, line="W4_STEP4C", current=0, write=100)
np_tax("case 6", _p, 0, "nj", status="OVER_WITHHELD", reason="NO_EXTRA_ON_FORM", projected=4057, balance=-449,
       balanceAfter=-449)
np_head("case 6", _p, kind="OWE", owe=5, back=449, after="REFUND", afterBack=449)

# ---------------- case 7: a pay cut
_p = np_run("case 7", "single", "NJ", [np_person("NJ", 68625, {"priorWithheld": C1_PRIOR, "paychecks": 26,
                                                              "w4": {"status": "single", "step4c": 50},
                                                              "njw4": {"filingBox": 1, "rate": "B"}},
                                                  prior_salary=78000)], np_vals(fed=5987, nj=2244))
np_tax("case 7", _p, 0, "fed", status="DECREASE", projected=7280, balance=-1293, balanceAfter=-19, readingGap=8)
np_field("case 7", _p, 0, "fed", 0, current=5000, write=100)
np_tax("case 7", _p, 0, "nj", status="INCREASE", projected=1413, balance=831, balanceAfter=-1)
np_field("case 7", _p, 0, "nj", 0, current=0, write=3200)
np_head("case 7", _p, kind="OWE", owe=831, back=1293, after="EVEN")

# ---------------- case 8: New York City, IT-2104 lines 3 and 4
_p = np_run("case 8", "single", "NYC", [np_person("NY", 120000, {"paychecks": 24, "w4": W4S,
                                                                "it2104": {"status": "single", "line1": 1, "line2": 1,
                                                                           "line3": 20}})],
            np_vals(fed=17290, ny=6069, nyc=3904))
np_tax("case 8", _p, 0, "fed", status="INCREASE", projected=17280, balance=10, balanceAfter=-14, readingGap=10)
np_field("case 8", _p, 0, "fed", 0, write=100)
np_tax("case 8", _p, 0, "ny", status="DECREASE", projected=6574, balance=-505, balanceAfter=-25, tolerance=23)
np_field("case 8", _p, 0, "ny", 0, line="IT2104_LINE3", current=2000, write=0)
np_tax("case 8", _p, 0, "nyc", status="OVER_WITHHELD", reason="NO_EXTRA_ON_FORM", projected=4531, balance=-627)
np_head("case 8", _p, kind="OWE", owe=10, back=1132, after="REFUND", afterBack=652)

# ---------------- case 9: joint couple, both simple, split by pay
C9 = [np_person("NY", 104000, {"priorWithheld": {"fed": 14000, "ny": 5720, "nj": 2160}, "paychecks": 26}),
      np_person("NJ", 72000, {"paychecks": 24})]
_p = np_run("case 9", "joint", "NJ", C9, np_vals(fed=15899, ny=4946, nj=2802))
np_tax("case 9", _p, 0, "fed", status="INCREASE", route="SIMPLE", balance=1899, balanceAfter=-37, tolerance=48)
np_field("case 9", _p, 0, "fed", 0, share=1122, add=44)
np_field("case 9", _p, 0, "fed", 1, share=777, add=33)
np_tax("case 9", _p, 0, "ny", status="OVER_WITHHELD", reason="SIMPLE_VIEW", balance=-774)
np_tax("case 9", _p, 0, "nj", status="INCREASE", balance=642, balanceAfter=-6)
np_field("case 9", _p, 0, "nj", 0, line="NONE", add=0)
np_field("case 9", _p, 0, "nj", 1, line="NJW4_LINE5", add=27)
np_head("case 9", _p, kind="OWE", owe=2541, back=774, after="REFUND", afterBack=774)

# ---------------- case 10: one raise with forms, the other unchanged without forms; 10b with both forms
C10_S1 = {"priorWithheld": {"fed": 14000, "ny": 5720, "nj": 2160}, "paychecks": 26,
          "w4": {"status": "joint", "step3": 4600}, "it2104": {"status": "married", "line1": 2}, "otherStateTax": "no"}
_p = np_run("case 10", "joint", "NJ", [np_person("NY", 104000, C10_S1, prior_salary=100000),
                                       np_person("NJ", 72000, {"paychecks": 24})], np_vals(fed=15899, ny=4946, nj=2802))
np_tax("case 10", _p, 0, "fed", status="NO_PLAN", exactBlockedBy="FORMS_MISSING", exactBlockedSpouse=1,
       simpleBlockedBy="PAY_CHANGED")
np_tax("case 10", _p, 0, "ny", status="INCREASE", route="EXACT", projected=4886, balance=60, balanceAfter=-18)
np_field("case 10", _p, 0, "ny", 0, line="IT2104_LINE3", write=300)
np_tax("case 10", _p, 0, "nj", status="NO_PLAN", exactBlockedBy="FORMS_MISSING", exactBlockedSpouse=1)
np_head("case 10", _p, kind="INCOMPLETE")
_p = np_run("case 10b", "joint", "NJ", [np_person("NY", 104000, C10_S1, prior_salary=100000),
                                        np_person("NJ", 72000, {"paychecks": 24, "w4": {"status": "joint"},
                                                                "njw4": {"filingBox": 2, "line4": 2}})],
            np_vals(fed=15899, ny=4946, nj=2802))
np_tax("case 10b", _p, 0, "fed", status="INCREASE", route="EXACT", projected=7524, balance=8375, balanceAfter=-23,
       readingGap=12)
np_field("case 10b", _p, 0, "fed", 0, share=4949, write=19100)
np_field("case 10b", _p, 0, "fed", 1, share=3426, write=14300)
np_tax("case 10b", _p, 0, "ny", status="INCREASE", projected=4886, balance=60, balanceAfter=-18)
np_tax("case 10b", _p, 0, "nj", status="INCREASE", route="EXACT", projected=1440, balance=1362, balanceAfter=-6)
np_field("case 10b", _p, 0, "nj", 1, write=5700)
np_head("case 10b", _p, kind="OWE", owe=9797, after="EVEN")
checkeq("20.11 case 10b no large-extra warning", _p["warnings"], [])

# ---------------- case 11: married filing separately, one simple and one exact
_p = np_run("case 11", "separate", "NY",
            [np_person("NY", 72000, {"priorWithheld": {"fed": 6000, "ny": 3600}, "paychecks": 12}),
             np_person("NJ", 78000, {"paychecks": 52, "w4": W4S, "njw4": {"filingBox": 3}, "otherStateTax": "no"})],
            [np_vals(fed=6735, ny=3229), np_vals(fed=8055, ny=765, nj=2780)])
np_tax("case 11 A", _p, 0, "fed", status="INCREASE", route="SIMPLE", balance=735, balanceAfter=-9)
np_field("case 11 A", _p, 0, "fed", 0, add=62)
np_tax("case 11 A", _p, 0, "ny", status="OVER_WITHHELD", reason="SIMPLE_VIEW", balance=-371)
np_tax("case 11 B", _p, 1, "fed", status="INCREASE", route="EXACT", projected=8050, balance=5, balanceAfter=-47,
       tolerance=51, readingGap=11)
np_field("case 11 B", _p, 1, "fed", 1, write=100)
np_tax("case 11 B", _p, 1, "nj", status="OVER_WITHHELD", reason="NO_EXTRA_ON_FORM", projected=3141, balance=-361)
np_tax("case 11 B", _p, 1, "ny", status="PAY_DIRECTLY", reason="OUT_OF_STATE_EMPLOYER", projected=0, balance=765,
       directPayment=765, dueDate=None)
np_head("case 11", _p, kind="OWE", owe=1505, back=732, after="REFUND", afterBack=732)
checkeq("20.11 case 11 return people", [r["people"] for r in _p["returns"]], [[0], [1]])

# ---------------- case 12: "Married, but withhold at higher single rate"
_p = np_run("case 12", "joint", "NJ", [np_person("NY", 130000, {"paychecks": 26, "w4": {"status": "joint"},
                                                               "it2104": {"status": "higherSingle"},
                                                               "otherStateTax": "no"}),
                                       np_person("none", 0, {})], np_vals(fed=11107, ny=5855, nj=0))
np_tax("case 12", _p, 0, "fed", status="INCREASE", route="EXACT", projected=11102, balance=5, readingGap=3)
np_field("case 12", _p, 0, "fed", 0, write=100)
np_tax("case 12", _p, 0, "ny", status="OVER_WITHHELD", reason="NO_EXTRA_ON_FORM", projected=6871, balance=-1016,
       readingGap=42)
np_tax("case 12", _p, 0, "nj", status="BALANCED", route="EXACT", tax=0, projected=0, balance=0, balanceAfter=0)
np_head("case 12", _p, kind="OWE", owe=5, back=1016)
check("20.11 case 12 S19 sum of readingGap", sum(_p["returns"][0][j]["readingGap"] for j in ref.WH_TAXES), 45)
checkeq("20.11 case 12 spouse 2 person", _p["persons"][1], {"payChanged": False, "paychecks": None, "tableN": None})

# ---------------- case 13: 27 paychecks (simple, then exact)
_p = np_run("case 13 simple", "single", "NJ", [np_person("NJ", 78000, {"priorWithheld": C1_PRIOR, "paychecks": 27})],
            np_vals(fed=8055, nj=2780))
np_tax("case 13 simple", _p, 0, "fed", route="SIMPLE", balanceAfter=-11, tolerance=26)
np_field("case 13 simple", _p, 0, "fed", 0, add=58)
np_tax("case 13 simple", _p, 0, "nj", balanceAfter=-2)
np_field("case 13 simple", _p, 0, "nj", 0, add=26)
_p = np_run("case 13 exact", "single", "NJ", [np_person("NJ", 78000, {"priorWithheld": C1_PRIOR, "paychecks": 27,
                                                                     "w4": W4S, "njw4": {"filingBox": 1}})],
            np_vals(fed=8055, nj=2780))
np_tax("case 13 exact", _p, 0, "fed", status="INCREASE", route="EXACT", projected=7695, balance=360, balanceAfter=-18,
       readingGap=5)
np_field("case 13 exact", _p, 0, "fed", 0, write=1400)
np_tax("case 13 exact", _p, 0, "nj", status="OVER_WITHHELD", reason="NO_EXTRA_ON_FORM", projected=3058, balance=-278)
checkeq("20.11 case 13 tableN", _p["persons"][0]["tableN"], 26)

# ---------------- case 14: a count outside the four frequencies
_p = np_run("case 14", "single", "NJ", [np_person("NJ", 78000, {"priorWithheld": C1_PRIOR, "paychecks": 10, "w4": W4S})],
            np_vals(fed=8055, nj=2780))
np_tax("case 14", _p, 0, "fed", exactBlockedBy="PAYCHECKS_NOT_COVERED", exactBlockedSpouse=0, route="SIMPLE",
       balanceAfter=-5)
np_field("case 14", _p, 0, "fed", 0, add=156)
np_tax("case 14", _p, 0, "nj", exactBlockedBy="FORMS_MISSING", route="SIMPLE", balanceAfter=0)
np_field("case 14", _p, 0, "nj", 0, add=70)
checkeq("20.11 case 14 tableN", _p["persons"][0]["tableN"], None)

# ---------------- case 15: statuses only
check("20.11 15a v", ref.round_half_up(2000000, 26), 76923)
for _nm, _ps, _route in (("15a unchanged", None, "SIMPLE"), ("15a changed", 25000, "NONE")):
    _p = np_run(_nm, "single", "NJ", [np_person("NY", 20000, {"priorWithheld": {"fed": 1500, "ny": 600, "yonkers": 80},
                                                             "paychecks": 26, "it2104": {"status": "single"}},
                                                prior_salary=_ps, yk=True)],
                np_vals(fed=1500, ny=600, yonkers=80))
    np_tax(_nm, _p, 0, "yonkers", exactBlockedBy="YONKERS_LOW_PAY", exactBlockedSpouse=0, route=_route,
           status="BALANCED" if _route == "SIMPLE" else "NO_PLAN")
_p = np_run("15b", "single", "NJ", [np_person("NJ", 91000, dict(C6_NY, w4={"status": "single", "step4c": "abc"}),
                                             prior_salary=78000)], np_vals(fed=10915, nj=3608))
checkeq("20.11 15b warnings", _p["warnings"], ["Spouse 1 next-year w4.step4c is not valid; that form is not used."])
np_tax("15b", _p, 0, "fed", status="NO_PLAN", exactBlockedBy="FORM_ENTRY_INVALID", exactBlockedSpouse=0)
np_tax("15b", _p, 0, "nj", status="OVER_WITHHELD", reason="NO_EXTRA_ON_FORM", balance=-449)
_p = np_run("15c", "single", "NJ", [np_person("NJ", 78000, {"priorWithheld": {"fed": 6500}, "paychecks": 26})],
            np_vals(fed=8055, nj=2780))
np_tax("15c", _p, 0, "nj", status="NO_PLAN", exactBlockedBy="FORMS_MISSING", simpleBlockedBy="PRIOR_WITHHELD_BLANK")
np_head("15c", _p, kind="INCOMPLETE")
checkeq("20.11 15d stage returns None", ref.plan_next_year(2027, "single", "NJ", [np_person("NJ", 78000),
                                                                              np_person("none", 0)], None,
                                                         [np_vals(fed=8055, nj=2780)]), None)

# ---------------- case 16: plan year 2026, a federal cut to $0 where the dollar reading is the smaller (Simple plan 17)
check("20.11 case 16 g", ref.round_half_up(1797820, 26), 69147)
check("20.11 case 16 d", ref.round_half_up(500000, 26), 19231)
check("20.11 case 16 fed a / b", (ref.fed_paycheck(2026, 49916, 26, "single", step4c=323),
                                  ref.fed_paycheck(2026, 49916, 26, "single", step4c=323, round_to_dollar=True)), (323, 300))
check("20.11 case 16 fed a / b at Step 4(c) 0", (ref.fed_paycheck(2026, 49916, 26, "single"),
                                                ref.fed_paycheck(2026, 49916, 26, "single", round_to_dollar=True)), (0, 0))
C16_NY = {"paychecks": 26, "w4": {"status": "single", "step4c": 3.23}, "njw4": {"filingBox": 1}}
_p = np_run("case 16", "single", "NJ", [np_person("NJ", D("17978.20"), C16_NY, dcfsa=5000)], np_vals(fed=-502), year=2026)
np_tax("case 16", _p, 0, "fed", status="DECREASE", reason="NONE", route="EXACT", exactBlockedBy=None, tax=-502,
       projected=78, balance=-580, balanceAfter=-502, readingGap=6, tolerance=25)
np_field("case 16", _p, 0, "fed", 0, line="W4_STEP4C", share=580, paychecks=26, current=323, write=0, add=0)
_c16 = copy.deepcopy(C16_NY)
_c16["w4"]["step4c"] = 0
_p = np_run("case 16 rerun", "single", "NJ", [np_person("NJ", D("17978.20"), _c16, dcfsa=5000)], np_vals(fed=-502),
            year=2026)
np_tax("case 16 rerun", _p, 0, "fed", route="EXACT", projected=0, balance=-502, status="OVER_WITHHELD",
       reason="NO_EXTRA_ON_FORM", balanceAfter=-502)
# Derived from the 20.5.4 text (not a 20.11 case): Step 4(c) 0.40 reads a = 40, b = 0; the cut of 40 drops nothing
# under the smaller reading, so cut_i becomes 0 (step 2) and the tax is UNDER_A_DOLLAR with its share kept (20.6).
_c16 = copy.deepcopy(C16_NY)
_c16["w4"]["step4c"] = 0.40
_p = np_run("case 16 cents only", "single", "NJ", [np_person("NJ", D("17978.20"), _c16, dcfsa=5000)],
            np_vals(fed=-502), year=2026)
np_tax("case 16 cents only", _p, 0, "fed", route="EXACT", projected=0, balance=-502, status="OVER_WITHHELD",
       reason="UNDER_A_DOLLAR", balanceAfter=-502, readingGap=11)
np_field("case 16 cents only", _p, 0, "fed", 0, line="NONE", share=502, current=None, write=None, add=0)

# ---------------- case 17: a federal cut to $0 of an amount with cents (NY6)
check("20.11 case 17 fed a / b", (ref.fed_paycheck(2027, 350000, 26, "single", box=True, step4c=40778),
                                  ref.fed_paycheck(2027, 350000, 26, "single", box=True, step4c=40778,
                                                   round_to_dollar=True)), (102422, 102400))
check("20.11 case 17 fed a / b at Step 4(c) 0", (ref.fed_paycheck(2027, 350000, 26, "single", box=True),
                                                ref.fed_paycheck(2027, 350000, 26, "single", box=True,
                                                                 round_to_dollar=True)), (61644, 61600))
C17_NY = {"paychecks": 26, "w4": {"status": "single", "step2": True, "step4c": 407.78},
          "njw4": {"filingBox": 1, "line5": 30}}
_p = np_run("case 17", "single", "NJ", [np_person("NJ", 91000, C17_NY)], np_vals(fed=10915, nj=3608))
np_tax("case 17", _p, 0, "fed", status="DECREASE", route="EXACT", tax=10915, projected=26624, balance=-15709,
       balanceAfter=-5101, readingGap=6, tolerance=25)
np_field("case 17", _p, 0, "fed", 0, line="W4_STEP4C", share=15709, current=40778, write=0)
np_tax("case 17", _p, 0, "nj", status="DECREASE", route="EXACT", balance=-1229, balanceAfter=-449)
np_field("case 17", _p, 0, "nj", 0, line="NJW4_LINE5", current=3000, write=0)
np_head("case 17", _p, kind="REFUND", owe=0, back=16938, after="REFUND", afterBack=5550)
_c17 = copy.deepcopy(C17_NY)
_c17["w4"]["step4c"] = 0
_p = np_run("case 17 rerun", "single", "NJ", [np_person("NJ", 91000, _c17)], np_vals(fed=10915, nj=3608))
np_tax("case 17 rerun", _p, 0, "fed", route="EXACT", tax=10915, projected=16016, balance=-5101)

# ---------------- case 18: a choice present but not a listed value (Simple plan 15, 16)
_nw4 = "Spouse 1 next-year w4.status is not valid; that form is not used."
_p = np_run("case 18", "single", "NJ", [np_person("NJ", 78000, {"priorWithheld": C1_PRIOR, "paychecks": 26,
                                                               "w4": {"status": "Single"}})], np_vals(fed=8055, nj=2780))
checkeq("20.11 case 18 warnings", _p["warnings"], [_nw4])
np_tax("case 18", _p, 0, "fed", status="INCREASE", route="SIMPLE", exactBlockedBy="FORM_ENTRY_INVALID",
       exactBlockedSpouse=0, simpleBlockedBy=None, projected=6500, balance=1555, balanceAfter=-5, tolerance=25)
np_field("case 18", _p, 0, "fed", 0, line="W4_STEP4C", add=60, share=1555)
np_tax("case 18", _p, 0, "nj", status="INCREASE", route="SIMPLE", exactBlockedBy="FORMS_MISSING", exactBlockedSpouse=0,
       projected=2080, balance=700, balanceAfter=-2)
np_field("case 18", _p, 0, "nj", 0, line="NJW4_LINE5", add=27)
np_head("case 18", _p, kind="OWE", owe=2255, back=0, after="EVEN", afterBack=0)
_p = np_run("case 18b", "single", "NJ", [np_person("NJ", 78000, {"priorWithheld": C1_PRIOR, "paychecks": 10,
                                                                "w4": {"status": "Single"}})], np_vals(fed=8055, nj=2780))
checkeq("20.11 case 18b warnings", _p["warnings"], [_nw4])
np_tax("case 18b", _p, 0, "fed", route="SIMPLE", exactBlockedBy="PAYCHECKS_NOT_COVERED", exactBlockedSpouse=0,
       status="INCREASE", balanceAfter=-5)
np_field("case 18b", _p, 0, "fed", 0, add=156)
np_tax("case 18b", _p, 0, "nj", route="SIMPLE", exactBlockedBy="FORMS_MISSING", exactBlockedSpouse=0,
       status="INCREASE", balanceAfter=0)
np_field("case 18b", _p, 0, "nj", 0, add=70)
# 20.4.1: the other choice examples are chosen and invalid; a group that is not an object has every entry blank
for _nm, _ny, _j, _code, _warn in (
        ("filingBox '1'", {"njw4": {"filingBox": "1"}}, "nj", "FORM_ENTRY_INVALID", "njw4.filingBox"),
        ("filingBox 7", {"njw4": {"filingBox": 7}}, "nj", "FORM_ENTRY_INVALID", "njw4.filingBox"),
        ("rate true", {"njw4": {"rate": True}}, "nj", "FORM_ENTRY_INVALID", "njw4.rate"),
        ("w4 status 7", {"w4": {"status": 7}}, "fed", "FORM_ENTRY_INVALID", "w4.status"),
        ("w4 not an object", {"w4": 7}, "fed", "FORMS_MISSING", None)):
    _ny = dict(_ny, priorWithheld=C1_PRIOR, paychecks=26)
    _p = np_run("choice " + _nm, "single", "NJ", [np_person("NJ", 78000, _ny)], np_vals(fed=8055, nj=2780))
    np_tax("choice " + _nm, _p, 0, _j, exactBlockedBy=_code, exactBlockedSpouse=0, route="SIMPLE")
    checkeq("20.4.1 choice %s warnings" % _nm, _p["warnings"],
            ["Spouse 1 next-year %s is not valid; that form is not used." % _warn] if _warn else [])
_p = np_run("choice otherStateTax 'Yes'", "single", "NJ",
            [np_person("NY", 48000, dict(C3_NY, otherStateTax="Yes"))], np_vals(fed=3995, ny=2002, nj=102))
np_tax("choice otherStateTax 'Yes'", _p, 0, "nj", exactBlockedBy="FORM_ENTRY_INVALID", exactBlockedSpouse=0)
# 20.4.3 person first (Simple plan 16): spouse 1 fails check 4, spouse 2 fails check 3; spouse 1's code is reported
_p = np_run("person first", "joint", "NJ",
            [np_person("NJ", 78000, {"paychecks": 10, "w4": {"status": "joint"}}),
             np_person("NJ", 72000, {"paychecks": 24})], np_vals(fed=8000, nj=2000))
np_tax("person first", _p, 0, "fed", exactBlockedBy="PAYCHECKS_NOT_COVERED", exactBlockedSpouse=0)

# ---------------- 20.4.1 cleaning: NW1 to NW5 strings
_p = np_run("clean", "joint", "NJ",
            [np_person("NY", 50000, {"priorSalary": "x", "priorWithheld": {"fed": -5}, "paychecks": 2.5,
                                     "it2104": {"status": "single", "nyPercent": 101}, "otherStateTax": "maybe"}),
             np_person("NJ", 50000, {"paychecks": 0, "njw4": {"filingBox": 6}})], np_vals(fed=5000, ny=1000, nj=1000),
            wp={"extraShareA": 2})
checkeq("20.11 cleaning warnings", sorted(_p["warnings"]), sorted([
    "Spouse 1 next-year priorSalary is not a number; left blank.",
    "Spouse 1 next-year priorWithheld.fed was negative; set to 0.",
    "Spouse 1 next-year paychecks must be a whole number from 1 to 366; left blank.",
    "Spouse 1 next-year it2104.nyPercent is not valid; that form is not used.",
    "Spouse 1 next-year otherStateTax is not valid; that form is not used.",
    "Spouse 2 next-year paychecks must be a whole number from 1 to 366; left blank.",
    "Spouse 2 next-year njw4.filingBox is not valid; that form is not used.",
    "withholdingPlan.extraShareA must be between 0 and 1; set to 1."]))
checkeq("20.11 cleaning priorSalary blank is pay changed", _p["persons"][0]["payChanged"], True)

# ---------------- whole households (2027, the 18.14 returns): the stage numbers come out of compute()
NP_HH = {}


def np_hh(name, status, home, spouses, deps=(), **kw):
    inp = {"year": 2027, "filingStatus": status, "home": home, "spouses": spouses,
           "dependents": [{"age": a} for a in deps]}
    inp.update(kw)
    r = ref.compute(copy.deepcopy(inp))
    NP_HH[name] = (inp, r)
    return r


def np_sp(ws, salary, ny, prior_salary=None, **kw):
    s = {"workState": ws, "salary": salary, "nextYear": dict(copy.deepcopy(ny))}
    s["nextYear"].setdefault("priorSalary", salary if prior_salary is None else prior_salary)
    s.update(kw)
    return s


_h = np_hh("case 1", "single", "NJ", [np_sp("NJ", 78000, {"priorWithheld": C1_PRIOR, "paychecks": 26})])
np_tax("hh case 1", _h["nextYearPlan"], 0, "fed", tax=8055, balance=1555, balanceAfter=-5)
np_tax("hh case 1", _h["nextYearPlan"], 0, "nj", tax=2780, balance=700)
_h = np_hh("case 3", "single", "NJ", [np_sp("NY", 48000, C3_NY)], interest=4000)
np_tax("hh case 3", _h["nextYearPlan"], 0, "fed", tax=3995, balance=483)
np_tax("hh case 3", _h["nextYearPlan"], 0, "ny", tax=2002, balance=15)
np_tax("hh case 3", _h["nextYearPlan"], 0, "nj", tax=102, directPayment=102)
_h = np_hh("case 6", "single", "NJ", [np_sp("NJ", 91000, C6_NY, prior_salary=78000)])
np_head("hh case 6", _h["nextYearPlan"], kind="OWE", owe=5, back=449, after="REFUND", afterBack=449)
_h = np_hh("case 8", "single", "NYC", [np_sp("NY", 120000, {"paychecks": 24, "w4": W4S,
                                                           "it2104": {"status": "single", "line1": 1, "line2": 1,
                                                                      "line3": 20}})])
np_head("hh case 8", _h["nextYearPlan"], kind="OWE", owe=10, back=1132, after="REFUND", afterBack=652)
_h = np_hh("case 9", "joint", "NJ", [np_sp("NY", 104000, {"priorWithheld": {"fed": 14000, "ny": 5720, "nj": 2160},
                                                         "paychecks": 26}), np_sp("NJ", 72000, {"paychecks": 24})],
           deps=(9, 9))
np_head("hh case 9", _h["nextYearPlan"], kind="OWE", owe=2541, back=774, after="REFUND", afterBack=774)
_h = np_hh("case 11", "separate", "NY",
           [np_sp("NY", 72000, {"priorWithheld": {"fed": 6000, "ny": 3600}, "paychecks": 12}),
            np_sp("NJ", 78000, {"paychecks": 52, "w4": W4S, "njw4": {"filingBox": 3}, "otherStateTax": "no"})])
np_head("hh case 11", _h["nextYearPlan"], kind="OWE", owe=1505, back=732, after="REFUND", afterBack=732)
_h = np_hh("case 12", "joint", "NJ", [np_sp("NY", 130000, {"paychecks": 26, "w4": {"status": "joint"},
                                                          "it2104": {"status": "higherSingle"}, "otherStateTax": "no"}),
                                      np_sp("none", 0, {})])
np_head("hh case 12", _h["nextYearPlan"], kind="OWE", owe=5, back=1016)

# ---------------- 20.10 NY1 and NY2: no nextYear, no key; every other output identical with and without it
for _nm, (_inp, _r) in NP_HH.items():
    _bare = copy.deepcopy(_inp)
    for _s in _bare["spouses"]:
        _s.pop("nextYear", None)
    _r0 = ref.compute(_bare)
    check("20.10 NY1 %s no key without nextYear" % _nm, "nextYearPlan" in _r0, False)
    _r1 = dict(_r)
    _r1.pop("nextYearPlan")
    checkeq("20.10 NY2 %s other outputs unchanged" % _nm, json.dumps(_r1, default=str, sort_keys=True),
            json.dumps(_r0, default=str, sort_keys=True))
_r0 = ref.compute({"year": 2027, "filingStatus": "single", "home": "NJ", "spouses": [{"workState": "NJ", "salary": 78000}]})
check("20.11 15d / NY1 whole household", "nextYearPlan" in _r0, False)

# ---------------- 20.10 NY3 to NY7 and NY9 on every stage run above; NY6 by writing the lines and running again
for (_nm, _y, _st, _hm, _ppl, _wp, _vals, _p) in list(NP_RUNS):
    for _r, _ret in enumerate(_p["returns"]):
        for _j in ref.WH_TAXES:
            _t = _ret[_j]
            if _t["route"] == "SIMPLE":
                check("20.10 NY3 %s %s simple not when exact" % (_nm, _j), _t["exactBlockedBy"] is not None, True)
                check("20.10 NY3 %s %s simple needs unchanged pay" % (_nm, _j),
                      all(not _p["persons"][i]["payChanged"] for i in _ret["people"]), True)
                _hold = _ppl[_ret["people"][0]]["nextYear"]["priorWithheld"][_j]
                check("20.10 NY9 %s %s" % (_nm, _j), _t["projected"], (int(D(str(_hold)) * 100) + 50) // 100)
            if _t["status"] == "INCREASE":
                check("20.10 NY4 %s %s" % (_nm, _j), -_t["tolerance"] <= _t["balanceAfter"] <= 0
                      and sum(f["share"] for f in _t["people"]) == _t["balance"], True)
            if _t["status"] == "DECREASE":           # NY5 as restated in 20.10: every write below current
                check("20.10 NY5 %s %s" % (_nm, _j), _t["balance"] < _t["balanceAfter"] <= 0 and all(
                    f["write"] is None or 0 <= f["write"] < f["current"] for f in _t["people"]) and any(
                    f["write"] is not None for f in _t["people"]), True)
            if _t["status"] == "OVER_WITHHELD":      # 20.5.4: balanceAfter = balance and no field lowered
                checkeq("20.5.4 %s %s over-withheld writes nothing" % (_nm, _j),
                        (_t["balanceAfter"], [(f["line"], f["write"]) for f in _t["people"]]),
                        (_t["balance"], [("NONE", None)] * len(_t["people"])))
            if _t["route"] == "EXACT" and _t["status"] in ("INCREASE", "DECREASE"):
                _ppl2 = copy.deepcopy(_ppl)
                _grp, _key = ref.NP_LINE_VALUE[_j]
                for _f in _t["people"]:
                    if _f["line"] != "NONE":
                        _ppl2[_f["spouse"]]["nextYear"].setdefault(_grp, {})[_key] = float(D(_f["write"]) / 100)
                _p2 = ref.plan_next_year(_y, _st, _hm, _ppl2, _wp, _vals)
                _t2 = _p2["returns"][_r][_j]
                checkeq("20.10 NY6 %s %s" % (_nm, _j), (_t2["balance"], _t2["route"], _t2["tax"]),
                        (_t["balanceAfter"], "EXACT", _t["tax"]))

# ---------------- 20.10 NY8: joint swap (case 9, case 10b) and separate independence (case 11)
for _nm in ("case 9", "case 10b"):
    _run = [x for x in NP_RUNS if x[0] == _nm][0]
    _p = _run[7]
    _sw = copy.deepcopy([_run[4][1], _run[4][0]])       # the household prior sits on spouses[0]: it moves with the swap
    _sw[0]["nextYear"]["priorWithheld"] = _sw[1]["nextYear"].pop("priorWithheld", None)
    _ps = ref.plan_next_year(2027, "joint", "NJ", _sw, None, _run[6])
    for _j in ref.WH_TAXES:
        _a, _b = _p["returns"][0][_j], _ps["returns"][0][_j]
        _keys = ("status", "reason", "route", "simpleBlockedBy", "tax", "projected", "balance", "balanceAfter",
                 "tolerance", "readingGap", "directPayment", "dueDate")
        checkeq("20.10 NY8 %s %s tax-level" % (_nm, _j), [_a[k] for k in _keys], [_b[k] for k in _keys])
        _strip = lambda f: {k: v for k, v in f.items() if k != "spouse"}
        checkeq("20.10 NY8 %s %s fields swap" % (_nm, _j), [_strip(f) for f in _a["people"]],
                [_strip(f) for f in reversed(_b["people"])])
    checkeq("20.10 NY8 %s headline" % _nm, _p["headline"], _ps["headline"])
_run = [x for x in NP_RUNS if x[0] == "case 11"][0]
_alt = copy.deepcopy(_run[4])
_alt[0]["nextYear"]["paychecks"] = 24
_alt[0]["nextYear"]["priorWithheld"]["fed"] = 100
_pa = ref.plan_next_year(2027, "separate", "NY", _alt, None, _run[6])
checkeq("20.10 NY8 case 11 return B depends only on Spouse 2", _pa["returns"][1], _run[7]["returns"][1])


# ---------------- 20.10 NY7: exact projection from the section 19 functions, called directly
_fp7 = lambda w, n, **k: min(ref.fed_paycheck(2027, w, n, "single", **k), ref.fed_paycheck(2027, w, n, "single", round_to_dollar=True, **k))
for _nm, _x, _P in (("case 3", _fp7(400000, 12), 12), ("case 4", _fp7(350000, 26, step4c=10000), 26),
                    ("case 8", _fp7(500000, 24), 24), ("case 13 exact", _fp7(288889, 26), 27)):
    _t = [x for x in NP_RUNS if x[0] == _nm][0][7]["returns"][0]["fed"]
    check("20.10 NY7 %s fed" % _nm, _t["projected"], (_x * _P + 50) // 100)
_t = [x for x in NP_RUNS if x[0] == "case 8"][0][7]["returns"][0]
check("20.10 NY7 case 8 ny", _t["ny"]["projected"], (ref.nys_paycheck(2027, 500000, 24, "single", 1, 2000)["total"] * 24 + 50) // 100)
check("20.10 NY7 case 8 nyc", _t["nyc"]["projected"], (ref.nyc_paycheck(2027, 500000, 24, "single", 1)["total"] * 24 + 50) // 100)

# =====================================================================================================================
# Spec 21.11 N5 to N11 (Near zero 1): Form W-4 Step 3 by 21.3.1 steps 8 to 11. New Jersey home, New Jersey jobs, plain
# entries, 2027. Stage level: the 19.4 amounts per paycheck the cases print (reading "a" without dollar rounding, "b"
# with it); whole households: the next-year values, b_r(v) = nextYearPlan.returns[r].fed.balance at the probe points
# the cases print, and S_r from the search of steps 10 and 11 run here on the reference. Every expected number is
# copied from the spec text.
# =====================================================================================================================
_NZ_G = ref.PARAMS[2027]["paycheck"]["fed"]["w4Step3"]


def nz_input(status, pays, deps, w4st, box, step3):
    """pays: next-year salary per person (0: not working); deps: [(age, claimedBy or None)]; step3: dollars per person."""
    sps = []
    for k, p in enumerate(pays):
        if not p:
            sps.append({"workState": "none", "salary": 0})
            continue
        sps.append({"workState": "NJ", "salary": p, "nextYear": {
            "priorSalary": p, "paychecks": 26, "njw4": {"filingBox": box, "line4": 0, "line5": 0},
            "w4": {"status": w4st, "step2": False, "step3": step3[k], "step4a": 0, "step4b": 0, "step4c": 0}}})
    dl = []
    for a, c in deps:
        d = {"age": a}
        if c is not None:
            d["claimedBy"] = c
        dl.append(d)
    return {"year": 2027, "filingStatus": status, "home": "NJ", "spouses": sps, "dependents": dl}


def nz_vals(res, status, r):
    if status != "separate":
        return res["values"]
    return [x for x in res["returns"] if x["spouse"] == r][0]["values"]


def nz_b(status, pays, deps, w4st, box, step3, r):
    t = ref.compute(nz_input(status, pays, deps, w4st, box, step3))["nextYearPlan"]["returns"][r]["fed"]
    return t["balance"], t["route"]


def nz_search(status, pays, deps, w4st, box):
    """21.3.1 steps 1 to 11 on the reference: S_r per person (None without a Form W-4) and (A, K, M, U) per return."""
    c0 = ref.compute(nz_input(status, pays, deps, w4st, box, [0, 0]))
    rets = [0, 1] if status == "separate" else [0]
    working = [k for k, p in enumerate(pays) if p]
    s3 = [0 if p else None for p in pays]
    info = {}
    for r in rets:
        if status == "separate":
            carrier = r if r in working else None
            mine = [a for a, c in deps if c == r]
        else:
            carrier = (max(working, key=lambda k: (pays[k], -k)) if working else None)
            mine = [a for a, c in deps]
        if carrier is None:
            continue
        v = nz_vals(c0, status, r)
        nc = len([a for a in mine if a < _NZ_G["childAgeLimit"]])
        A = (nc * _NZ_G["perChild"] + (len(mine) - nc) * _NZ_G["perOtherDependent"]) if v["fed_agi"] * 100 <= _NZ_G["incomeLimit"][status] else 0
        K = 100 * (v["fed_ctc_nonrefundable"] + v["fed_actc"])
        M = max(0, v["fed_addl_medicare_withheld"] - v["fed_addl_medicare"])
        U = max(A, K) // 100
        info[r] = (A // 100, K // 100, M, U, carrier)
        s3[carrier] = A // 100
    x0 = list(s3)
    for r, (A, K, M, U, carrier) in info.items():
        def b(val):
            st = list(x0)
            st[carrier] = val
            return nz_b(status, pays, deps, w4st, box, st, r)
        bal, route = b(A)
        if U <= A or route != "EXACT" or bal > -M:
            continue
        lo, hi = A, U
        while lo < hi:
            mid = lo + (hi - lo + 1) // 2
            if b(mid)[0] <= -M:
                lo = mid
            else:
                hi = mid - 1
        s3[carrier] = lo
    return s3, info


_fp = ref.fed_paycheck
for _nm, _args, _want in (
        ("N5 b(0)", (1630769, 26, "joint", 0), (301961, 302000)), ("N5 b(14,900)", (1630769, 26, "joint", 1490000), (244654, 244700)),
        ("N6 b(16,100)", (1534615, 26, "joint", 1610000), (216961, 217000)),
        ("N7 b(0)", (1542308, 26, "joint", 0), (280731, 280700)), ("N7 b(16,050)", (1542308, 26, "joint", 1605000), (219000, 219000)),
        ("N8 b(4,545)", (1542308, 26, "joint", 454500), (263250, 263300)), ("N8 b(4,546)", (1542308, 26, "joint", 454600), (263246, 263200)),
        ("N9 Spouse 1", (1461538, 26, "joint", 0), (261346, 261300)), ("N9 Spouse 2", (115385, 26, "joint", 0), (0, 0)),
        ("N10 A b(0)", (884615, 26, "single", 0), (169158, 169200)), ("N10 A b(2,419)", (884615, 26, "single", 241900), (159854, 159900)),
        ("N10 A b(2,420)", (884615, 26, "single", 242000), (159850, 159800)), ("N10 B b(2,300)", (230769, 26, "single", 230000), (10200, 10200)),
        ("N11 b(9,200)", (153846, 26, "hoh", 920000), (0, 0))):
    _w, _n, _st, _s3 = _args
    check("21.11 %s paycheck a and b" % _nm, (_fp(2027, _w, _n, _st, step3=_s3), _fp(2027, _w, _n, _st, step3=_s3, round_to_dollar=True)), _want)

_K7 = [(9, None)] * 7
NZ_CASES = (
    # name, status, pays, deps, W-4 status, NJ-W4 box, values per return, probes [(return, Step 3 per person, balance)], S
    ("N5", "joint", [424000, 0], _K7, "joint", 2,
     {0: dict(fed_agi=424000, fed_regular_tax=78510, fed_ctc_nonrefundable=14900, fed_actc=0, fed_addl_medicare=1566,
              fed_addl_medicare_withheld=2016, fed_total_tax=65176)},
     [(0, [0, 0], -15350), (0, [14900, 0], -450)], [14900, None]),
    ("N6", "joint", [399000, 0], _K7, "joint", 2,
     {0: dict(fed_agi=399000, fed_ctc_nonrefundable=16100, fed_actc=0, fed_addl_medicare=1341, fed_addl_medicare_withheld=1791,
              fed_total_tax=57751)},
     [(0, [16100, 0], -450)], [16100, None]),
    ("N7", "joint", [401000, 0], _K7, "joint", 2,
     {0: dict(fed_agi=401000, fed_ctc_nonrefundable=16050, fed_actc=0, fed_addl_medicare=1359, fed_addl_medicare_withheld=1809,
              fed_total_tax=58299)},
     [(0, [0, 0], -16492), (0, [16050, 0], -450)], [16050, None]),
    ("N8", "joint", [401000, 0], [(9, None)] * 2, "joint", 2,
     {0: dict(fed_ctc_nonrefundable=4550, fed_actc=0, fed_total_tax=69799, fed_addl_medicare_withheld=1809, fed_addl_medicare=1359)},
     [(0, [0, 0], -4992), (0, [4545, 0], -455), (0, [4546, 0], -442)], [4545, None]),
    ("N9", "joint", [380000, 30000], [(9, None)] * 3, "joint", 2,
     {0: dict(fed_agi=410000, fed_ctc_nonrefundable=6400, fed_actc=0, fed_addl_medicare=1440, fed_addl_medicare_withheld=1620,
              fed_total_tax=70190)},
     [(0, [0, 0], 632)], [0, 0]),
    ("N10", "separate", [230000, 60000], [(9, 0), (5, 0), (12, 1)], "single", 3,
     {0: dict(fed_agi=230000, fed_ctc_nonrefundable=3100, fed_actc=0, fed_addl_medicare=945, fed_addl_medicare_withheld=270,
              fed_total_tax=41826),
      1: dict(fed_agi=60000, fed_ctc_nonrefundable=2300, fed_total_tax=2655)},
     [(0, [0, 2300], -2425), (0, [2419, 2300], -6), (0, [2420, 2300], 8), (1, [2419, 2300], 3), (0, [2419, 0], -6)], [2419, 2300]),
    ("N11", "hoh", [40000, 0], [(9, None)] * 4, "hoh", 4,
     {0: dict(fed_agi=40000, fed_regular_tax=1508, fed_ctc_nonrefundable=1508, fed_actc=5625, fed_eitc=5260, fed_total_tax=-10885)},
     [(0, [9200, 0], -10885)], [9200, None]),
)
for _nm, _st, _pays, _deps, _w4, _box, _vals, _probes, _S in NZ_CASES:
    _r0 = ref.compute(nz_input(_st, _pays, _deps, _w4, _box, [0, 0]))
    for _r, _want in _vals.items():
        _v = nz_vals(_r0, _st, _r)
        checkeq("21.11 %s return %d values" % (_nm, _r), {k: _v[k] for k in _want}, _want)
    for _r, _s3, _bal in _probes:
        checkeq("21.11 %s b_%d at Step 3 %s" % (_nm, _r, _s3), nz_b(_st, _pays, _deps, _w4, _box, _s3, _r), (_bal, "EXACT"))
    checkeq("21.11 %s Step 3 by 21.3.1 steps 1 to 11" % _nm, nz_search(_st, _pays, _deps, _w4, _box)[0], _S)

# =====================================================================================================================
# Spec 21.3.3 to 21.3.5 (State allowances 1 to 6): Form IT-2104 lines 1 and 2 from the worksheet count, Form NJ-W4 line 3
# letter from the wage chart. The data (21.3.5) is checked value for value against the spec tables; the worksheet (step
# 12), the nonwage reduction (13), the count (14), the carrier (15), Z (16), the down scan (17, 18) and the letter
# (19 to 23) are worked here from the spec text on the reference's own outputs (ref.py has the data only; no function
# there reads it). Worked cases N12 to N19 of 21.11: every expected number is copied from the spec text.
# =====================================================================================================================
from decimal import Decimal, ROUND_HALF_UP  # noqa: E402
for _y in (2026, 2027):
    checkeq("21.3.5 it2104Worksheet %d" % _y, ref.PARAMS[_y]["paycheck"]["ny"]["it2104Worksheet"], {
        "perSmallCredit": 1, "perLargeCredit": 3, "nycSchool": 2, "hohOneJob": 2, "unit": 100000,
        "stdDeductionTable": {"joint": 1605000, "single": 800000, "hoh": 1120000, "separate": 800000},
        "nonwageThreshold": 100000, "nonwageUnit": 100000, "copyAbove": 14})
    checkeq("21.3.5 wageChart %d" % _y, ref.PARAMS[_y]["paycheck"]["nj"]["wageChart"], {
        "bands": [[0, 1000000], [1000100, 2000000], [2000100, 3000000], [3000100, 4000000], [4000100, 5000000],
                  [5000100, 6000000], [6000100, 7000000], [7000100, 8000000], [8000100, 9000000], [9000001, None]],
        "cells": ["BBBBBBBBBB", "BBBBCCCCCC", "BBBAADDDDD", "BBAAAAAEEE", "BCAAAAAEEE",
                  "BCDAAAEEEE", "BCDAAEEEEE", "BCDEEEEEEE", "BCDEEEEEEE", "BCDEEEEEEE"]})

_ST_W4 = {"joint": "joint", "single": "single", "hoh": "hoh", "separate": "single"}
_ST_IT = {"joint": "married", "single": "single", "hoh": "single", "separate": None}
_ST_BOX = {"joint": 2, "single": 1, "hoh": 4, "separate": 3}
_ST_N = {12: 12, 24: 24, 26: 26, 27: 26, 52: 52, 53: 52}        # 20.2.2 table count


def st_input(status, home, people, deps=(), extra=None, it_sep=None, paychecks=26, year=2027):
    """people: [(workState, salary)] or [(workState, salary, k401)]; deps: [(age, claimedBy or None)]. Plain entries of 21.3,
    otherStateTax "no" where the question shows (16.5 "O"), Step 3 0 (it moves no state balance, 21.3.3 "Order")."""
    sps = []
    for p in people:
        ws, sal = p[0], p[1]
        sp = {"workState": ws, "salary": sal}
        if len(p) > 2:
            sp["k401"] = p[2]
        if ws in ("NY", "NJ"):
            ny = {"priorSalary": sal, "paychecks": paychecks,
                  "w4": {"status": _ST_W4[status], "step2": False, "step3": 0, "step4a": 0, "step4b": 0, "step4c": 0}}
            if ws == "NY":
                t = {}
                st = it_sep if status == "separate" else _ST_IT[status]
                if st:
                    t["status"] = st
                t["line1"] = 0
                if home == "NYC":
                    t["line2"] = 0
                t["line3"] = 0
                if home == "NYC":
                    t["line4"] = 0
                if home == "Yonkers":
                    t["line5"] = 0
                ny["it2104"] = t
            else:
                ny["njw4"] = {"filingBox": _ST_BOX[status], "line4": 0, "line5": 0}
            if (home == "NJ" and ws == "NY") or (home != "NJ" and ws == "NJ"):
                ny["otherStateTax"] = "no"
            sp["nextYear"] = ny
        sps.append(sp)
    if len(sps) == 1:
        sps.append({"workState": "none", "salary": 0})
    dl = []
    for a, c in deps:
        d = {"age": a}
        if c is not None:
            d["claimedBy"] = c
        dl.append(d)
    x = {"year": year, "filingStatus": status, "home": home, "spouses": sps, "dependents": dl}
    x.update(extra or {})
    return x


def _st_cents(v):
    return int((Decimal(str(v)) * 100).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def _st_working(x):
    ppl = [0] if x["filingStatus"] in ("single", "hoh") else [0, 1]
    return [i for i in ppl if x["spouses"][i].get("workState") in ("NY", "NJ")]


def _st_people_on(x, r):
    if x["filingStatus"] == "separate":
        return [r]
    return [0] if x["filingStatus"] in ("single", "hoh") else [0, 1]


def _st_deps_on(x, r):
    """21.3.1 step 1 (the cases give claimedBy explicitly; a missing one is not worked out here)."""
    deps = x.get("dependents") or []
    if x["filingStatus"] != "separate":
        return deps
    if any(d.get("claimedBy") not in (0, 1) for d in deps):
        raise ValueError("default claimant not worked out in these tests")
    return [d for d in deps if d["claimedBy"] == r]


def st_nonwage(x, r):
    """21.3.3 step 13: q_r in cents (qualDividends not added; separate: each amount split by investmentShareA, half up)."""
    keys = ("interest", "ordDividends", "stGains", "ltGains")
    amts = [_st_cents(max(0, x.get(k) or 0)) for k in keys]
    if x["filingStatus"] != "separate":
        return sum(amts)
    s = (x.get("allocation") or {}).get("investmentShareA", 0.5)
    s = Decimal(str(min(1, max(0, s))))
    part = (lambda c: int((Decimal(c) * s).quantize(Decimal(1), rounding=ROUND_HALF_UP))) if r == 0 else \
        (lambda c: int((Decimal(c) * (1 - s)).quantize(Decimal(1), rounding=ROUND_HALF_UP)))
    return sum(part(c) for c in amts)


def st_lines(V, n_deps, status, home, G):
    """21.3.3 step 12: lines 6 to 18, 19 and 31 from the return's values V."""
    L = {6: n_deps, 7: 0, 8: G["perSmallCredit"] if V["ny_household_credit"] > 0 else 0, 9: 0,
         10: G["perLargeCredit"] if V["ny_care_credit"] > 0 else 0,
         11: G["perLargeCredit"] if V["ny_eitc"] > 0 else 0,
         12: G["perLargeCredit"] if V["ny_escc"] > 0 else 0,
         13: G["nycSchool"] if home == "NYC" else 0, 14: 0,
         15: G["hohOneJob"] if status == "hoh" else 0, 16: 0, 17: 0, 18: 0}
    if V["ny_itemizes"]:
        over = Decimal(str(V["ny_deduction"])) * 100 - G["stdDeductionTable"][status]
        L[18] = int(max(Decimal(0), over) // G["unit"])
    L[19] = sum(L[k] for k in range(6, 19))
    L[31] = L[6] + L[15] + L[16] + L[17] + L[18]
    return L


def st_count(L, q, home, G):
    """21.3.3 steps 13 and 14: R_r, W1_r and (NYC home) W2_r."""
    R = q // G["nonwageUnit"] if q > G["nonwageThreshold"] else 0
    return R, max(0, L[19] - R), (max(0, L[31] - R) if home == "NYC" else None)


def st_carrier(x, r):
    """21.3.3 step 15: the person on r with workState NY who carries the count (joint: the higher next-year pay)."""
    ny = [i for i in _st_working(x) if i in _st_people_on(x, r) and x["spouses"][i]["workState"] == "NY"]
    if not ny:
        return None
    if x["filingStatus"] == "joint" and len(ny) == 2:
        return 1 if _st_cents(x["spouses"][1]["salary"]) > _st_cents(x["spouses"][0]["salary"]) else 0
    return ny[0]


def st_z(x, who):
    """21.3.3 step 16: (g, Z1, Z2) or None when Question 2 gives no table count."""
    P = x["spouses"][who]["nextYear"].get("paychecks")
    if P not in _ST_N:
        return None
    pc = ref.PARAMS[x["year"]]["paycheck"]
    N = _ST_N[P]
    g = int((Decimal(_st_cents(x["spouses"][who]["salary"])) / P).quantize(Decimal(1), rounding=ROUND_HALF_UP))
    c1, c2 = pc["nys"]["tableC"][N], pc["nyc"]["tableC"][N]
    return g, -(-g // c1), -(-g // c2)


def st_cell(x, p, r):
    """21.3.4 step 20: the letter both readings of the wage chart give, or None."""
    H = ref.PARAMS[x["year"]]["paycheck"]["nj"]["wageChart"]

    def band(c):
        for k, (lo, hi) in enumerate(H["bands"]):
            if c >= lo and (hi is None or c <= hi):
                return k
        return None

    def reading(net):
        def amt(i):
            sp = x["spouses"][i]
            c = _st_cents(sp.get("salary") or 0)
            return max(0, c - _st_cents(sp.get("k401") or 0)) if net else c
        Y = amt(p)
        O = sum(amt(i) for i in _st_people_on(x, r) if i != p)
        a, b = band(Y), band(O)
        return None if a is None or b is None else H["cells"][a][b]
    l1, l2 = reading(False), reading(True)
    return l1 if l1 is not None and l1 == l2 and l1 != "B" else None


def _st_vals(res, x, r):
    if x["filingStatus"] != "separate":
        return res["values"]
    return [q for q in res["returns"] if q["spouse"] == r][0]["values"]


def st_call(x0, boxes):
    """The next-year call on X'_0 with boxes {person: {"line1": a, "line2": c, "rate": letter}} changed."""
    x = copy.deepcopy(x0)
    for i, b in boxes.items():
        ny = x["spouses"][i]["nextYear"]
        for k, v in b.items():
            if k == "rate":
                if v is not None:
                    ny["njw4"]["rate"] = v
            else:
                ny["it2104"][k] = v
    return ref.compute(x)


def st_bal(res, r, j):
    t = res["nextYearPlan"]["returns"][r][j]
    return t["balance"], t["route"], t["status"], t["reason"]


def st_search(x0):
    """21.3.3 steps 12 to 18 and 21.3.4 steps 19 to 23 on the reference. Returns (boxes per person, info per return)."""
    status, home = x0["filingStatus"], x0["home"]
    G = ref.PARAMS[x0["year"]]["paycheck"]["ny"]["it2104Worksheet"]
    base = ref.compute(copy.deepcopy(x0))
    rets = [0, 1] if status == "separate" else [0]
    boxes, info = {}, {}
    for r in rets:
        V = _st_vals(base, x0, r)
        L = st_lines(V, len(_st_deps_on(x0, r)), status, home, G)
        q = st_nonwage(x0, r)
        R, W1, W2 = st_count(L, q, home, G)
        who = st_carrier(x0, r)
        o = info[r] = {"L": L, "q": q, "R": R, "W1": W1, "W2": W2, "carrier": who, "Z": None, "probes": {}}
        if who is None:
            continue
        z = st_z(x0, who)
        o["Z"] = z
        n1 = n2 = 0
        if z is not None:
            exact1 = st_bal(base, r, "ny")[1] == "EXACT" and (home != "Yonkers" or st_bal(base, r, "yonkers")[1] == "EXACT")
            if W1 > 0 and exact1:
                for a in range(min(W1, z[1]), -1, -1):
                    res = st_call(x0, {who: {"line1": a}})
                    o["probes"][("line1", a)] = st_bal(res, r, "ny")[0], (st_bal(res, r, "yonkers")[0] if home == "Yonkers" else None)
                    ny_b, yk_b = o["probes"][("line1", a)]
                    if ny_b <= 0 and (yk_b is None or yk_b <= 0):
                        n1 = a
                        break
            if home == "NYC" and W2 > 0 and st_bal(base, r, "nyc")[1] == "EXACT":
                for c in range(min(W2, z[2]), -1, -1):
                    res = st_call(x0, {who: {"line2": c}})
                    o["probes"][("line2", c)] = st_bal(res, r, "nyc")[0]
                    if o["probes"][("line2", c)] <= 0:
                        n2 = c
                        break
        boxes.setdefault(who, {})["line1"] = n1
        if home == "NYC":
            boxes[who]["line2"] = n2
    # NJ-W4 letters (21.3.4), per return
    for r in rets:
        nj_people = [i for i in _st_working(x0) if i in _st_people_on(x0, r) and x0["spouses"][i]["workState"] == "NJ"]
        if not nj_people:
            continue
        for i in nj_people:
            boxes.setdefault(i, {})["rate"] = None
        if home != "NJ" or _ST_BOX[status] not in (2, 4) or st_bal(base, r, "nj")[1] != "EXACT":
            continue
        cells = {i: st_cell(x0, i, r) for i in nj_people}
        combos = [{}]
        for i in nj_people:
            if cells[i]:
                combos = [{**c, i: None} for c in combos] + [{**c, i: cells[i]} for c in combos]
        bals = []
        for c in combos:
            b = st_bal(st_call(x0, {i: {"rate": v} for i, v in c.items()}), r, "nj")[0]
            bals.append((c, b))
        info.setdefault(r, {})["nj"] = bals
        blank = [b for c, b in bals if not any(c.values())][0]
        if blank >= 0:
            continue
        ok = [(c, b) for c, b in bals if b <= 0]
        ok.sort(key=lambda cb: (-cb[1], sum(1 for v in cb[0].values() if v), 1 if cb[0].get(1) else 0))
        for i, v in ok[0][0].items():
            boxes[i]["rate"] = v
    return boxes, info


# Worksheet lines one at a time (21.3.3 step 12), values V as the return would give them
_SG = ref.PARAMS[2027]["paycheck"]["ny"]["it2104Worksheet"]
_V0 = dict(ny_household_credit=0, ny_care_credit=0, ny_eitc=0, ny_escc=0, ny_itemizes=False, ny_deduction=8000)
for _nm, _v, _nd, _st, _hm, _line, _want in (
        ("line 6 dependents", {}, 3, "joint", "NJ", 6, 3),
        ("line 7 college tuition credit", {}, 0, "joint", "NJ", 7, 0),
        ("line 8 household credit", {"ny_household_credit": 30}, 0, "single", "NY", 8, 1),
        ("line 8 no household credit", {}, 0, "single", "NY", 8, 0),
        ("line 9 real property tax credit", {}, 0, "single", "NY", 9, 0),
        ("line 10 care credit", {"ny_care_credit": 1}, 0, "joint", "NY", 10, 3),
        ("line 11 earned income credit", {"ny_eitc": 1}, 0, "joint", "NY", 11, 3),
        ("line 12 Empire State child credit", {"ny_escc": 330}, 0, "joint", "NY", 12, 3),
        ("line 13 NYC home", {}, 0, "joint", "NYC", 13, 2),
        ("line 13 Yonkers home", {}, 0, "joint", "Yonkers", 13, 0),
        ("line 14 other credits", {}, 0, "joint", "NYC", 14, 0),
        ("line 15 head of household", {}, 1, "hoh", "NY", 15, 2),
        ("line 15 single", {}, 0, "single", "NY", 15, 0),
        ("line 16 adjustments", {}, 0, "single", "NY", 16, 0),
        ("line 17 ECET", {}, 0, "single", "NY", 17, 0),
        ("line 18 not itemizing", {"ny_deduction": 50000}, 0, "joint", "NY", 18, 0),
        ("line 18 at the table amount", {"ny_itemizes": True, "ny_deduction": 16050}, 0, "joint", "NY", 18, 0),
        ("line 18 table + $1", {"ny_itemizes": True, "ny_deduction": 16051}, 0, "joint", "NY", 18, 0),
        ("line 18 table + $999", {"ny_itemizes": True, "ny_deduction": 17049}, 0, "joint", "NY", 18, 0),
        ("line 18 table + $1,000", {"ny_itemizes": True, "ny_deduction": 17050}, 0, "joint", "NY", 18, 1),
        ("line 18 table + $1,001", {"ny_itemizes": True, "ny_deduction": 17051}, 0, "joint", "NY", 18, 1),
        ("line 18 head of household table", {"ny_itemizes": True, "ny_deduction": 13200}, 1, "hoh", "NY", 18, 2),
        ("line 18 single table", {"ny_itemizes": True, "ny_deduction": 30999}, 0, "single", "NJ", 18, 22),
        ("line 18 separate table", {"ny_itemizes": True, "ny_deduction": 9000}, 0, "separate", "NJ", 18, 1),
        ("line 18 below the table (itemizing)", {"ny_itemizes": True, "ny_deduction": 7000}, 0, "separate", "NJ", 18, 0),
        ("line 19 sum", {"ny_care_credit": 5, "ny_escc": 5, "ny_itemizes": True, "ny_deduction": 18050}, 2, "joint", "NYC", 19, 2 + 3 + 3 + 2 + 2),
        ("line 31 sum", {"ny_care_credit": 5, "ny_escc": 5, "ny_itemizes": True, "ny_deduction": 18050}, 2, "joint", "NYC", 31, 2 + 2),
        ("line 31 head of household", {}, 2, "hoh", "NYC", 31, 4)):
    check("21.3.3 step 12 %s" % _nm, st_lines(dict(_V0, **_v), _nd, _st, _hm, _SG)[_line], _want)
# Steps 13 and 14: the nonwage edges ($0, $1,000, $1,000.01, $1,999.99, $2,000) and a negative count
_L5 = {19: 5, 31: 3}
for _q, _R in ((0, 0), (100000, 0), (100001, 1), (199999, 1), (200000, 2), (950000, 9)):
    check("21.3.3 step 13 R at q %d cents" % _q, st_count(_L5, _q, "NYC", _SG)[0], _R)
checkeq("21.3.3 step 14 W1, W2 at R 4", st_count(_L5, 400000, "NYC", _SG), (4, 1, 0))
checkeq("21.3.3 step 14 W1 below 0 is 0, no W2 outside NYC", st_count(_L5, 900000, "NJ", _SG), (9, 0, None))
check("21.3.3 step 13 q adds interest, ordinary dividends and gains, not qualified dividends",
      st_nonwage({"filingStatus": "joint", "interest": 400, "ordDividends": 300, "qualDividends": 300, "stGains": 200, "ltGains": 100.01}, 0), 100001)
checkeq("21.3.3 step 13 separate split by investmentShareA, half up each",
        (st_nonwage({"filingStatus": "separate", "interest": 0.03, "allocation": {"investmentShareA": 0.5}}, 0),
         st_nonwage({"filingStatus": "separate", "interest": 0.03, "allocation": {"investmentShareA": 0.5}}, 1)), (2, 2))
# Step 16: Z = ceil(g / C) with C the table C value for N
checkeq("21.3.3 step 16 Z for 120,000 every two weeks", st_z(st_input("single", "NJ", [("NY", 120000)]), 0), (461538, 120, 120))
checkeq("21.3.3 step 16 Z for 53 paychecks uses table 52", st_z(st_input("single", "NY", [("NY", 52000)], paychecks=53), 0),
        (98113, 51, 51))
checkeq("21.3.3 step 16 no Z for 10 paychecks", st_z(st_input("single", "NY", [("NY", 52000)], paychecks=10), 0), None)
# 21.3.4 step 20: the chart cell, both readings
_c = lambda a, b, k=0: st_cell(st_input("joint", "NJ", [("NJ", a, k), ("NJ", b)]), 0, 0)
for _nm, _args, _want in (
        ("300,000 / 15,000", (300000, 15000), "C"), ("15,000 / 300,000", (15000, 300000), "C"),
        ("10,000 own (band 0)", (10000, 300000), None), ("10,000.01 own (no band)", (10000.01, 300000), None),
        ("10,000.99 own (no band)", (10000.99, 300000), None), ("10,001 own", (10001, 300000), "C"),
        ("90,000 own other 90,000", (90000, 90000), "E"), ("90,000.01 own other 90,000.01", (90000.01, 90000.01), "E"),
        ("25,000 / 35,000 A", (25000, 35000), "A"), ("25,000 / 15,000 B is no letter", (25000, 15000), None),
        ("readings disagree: 401(k) moves the row", (41000, 15000, 2000), None),
        ("readings agree with 401(k)", (95000, 95000, 1000), "E")):
    checkeq("21.3.4 step 20 cell %s" % _nm, _c(*_args), _want)
checkeq("21.3.4 step 20 head of household: no other wages, column 0", st_cell(st_input("hoh", "NJ", [("NJ", 300000)], [(8, None)]), 0, 0), None)

# Worked cases N12 to N19 (21.11): values V, worksheet lines 6 to 18, W, Z, the probes printed and the written boxes
_NL = lambda *a: dict(zip(range(6, 19), a))
ST_CASES = (
    ("N12", st_input("single", "NJ", [("NY", 120000)]),
     {0: dict(ny_household_credit=0, ny_care_credit=0, ny_eitc=0, ny_escc=0, ny_itemizes=False, ny_deduction=8000)},
     {0: (_NL(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0), 0, 0, None, 0, (461538, 120, 120))},
     [(0, {0: {"line1": 0}}, "ny", (-99, "EXACT", "OVER_WITHHELD", "NO_EXTRA_ON_FORM"))],
     {0: {"line1": 0}}),
    ("N13", st_input("joint", "NJ", [("NY", 150000), ("NJ", 60000)], [(5, None), (10, None)],
                     {"propertyTax": 14000, "mortgageInterest": 22000, "donations": 3000, "childcare": 6000}),
     {0: dict(ny_household_credit=0, ny_care_credit=0, ny_eitc=0, ny_escc=0, ny_itemizes=True, ny_deduction=37050)},
     {0: (_NL(2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 21), 0, 23, None, 0, (576923, 150, 150))},
     [(0, {0: {"line1": 23}}, "ny", 522), (0, {0: {"line1": 16}}, "ny", 34), (0, {0: {"line1": 15}}, "ny", -36),
      (0, {0: {"line1": 0}}, "ny", -1082), (0, {0: {"line1": 14}}, "ny", -106),
      (0, {0: {"line1": 15}}, "ny", (-36, "EXACT", "OVER_WITHHELD", "NO_EXTRA_ON_FORM")),
      (0, {}, "nj", 1141), (0, {1: {"rate": "E"}}, "nj", 273)],
     {0: {"line1": 15}, 1: {"rate": None}}),
    ("N14", st_input("joint", "NJ", [("NJ", 300000), ("NJ", 15000)], [(8, None)]),
     {}, {0: (_NL(1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0), 0, 1, None, None, None)},
     [(0, {}, "nj", -1035), (0, {0: {"rate": "C"}}, "nj", -755), (0, {1: {"rate": "C"}}, "nj", -1035),
      (0, {0: {"rate": "C"}, 1: {"rate": "C"}}, "nj", -755),
      (0, {0: {"rate": "C"}}, "nj", (-755, "EXACT", "OVER_WITHHELD", "NO_EXTRA_ON_FORM"))],
     {0: {"rate": "C"}, 1: {"rate": None}}),
    ("N15", st_input("joint", "NYC", [("NY", 95000), ("none", 0)], [(2, None), (8, None)], {"childcare": 10000}),
     {0: dict(ny_escc=1500, ny_household_credit=0, ny_care_credit=0, ny_eitc=0, ny_itemizes=False)},
     {0: (_NL(2, 0, 0, 0, 0, 0, 3, 2, 0, 0, 0, 0, 0), 0, 7, 2, 0, (365385, 95, 95))},
     [(0, {0: {"line1": 7, "line2": 2}}, "ny", -1831), (0, {0: {"line1": 7, "line2": 2}}, "nyc", -927),
      (0, {}, "ny", -2234), (0, {}, "nyc", -1012)],
     {0: {"line1": 7, "line2": 2}}),
    ("N16", st_input("hoh", "Yonkers", [("NY", 60000)], [(6, None)], {"childcare": 5000}),
     {0: dict(ny_care_credit=1313, ny_escc=500, ny_household_credit=0, ny_eitc=0, ny_itemizes=False)},
     {0: (_NL(1, 0, 0, 0, 3, 0, 3, 0, 0, 2, 0, 0, 0), 0, 9, None, 0, (230769, 60, 60))},
     [(0, {0: {"line1": 9}}, "ny", -1672), (0, {0: {"line1": 9}}, "yonkers", -280), (0, {}, "ny", -2150), (0, {}, "yonkers", -360)],
     {0: {"line1": 9}}),
    ("N17", st_input("separate", "NY", [("NY", 100000), ("NY", 50000)], [(7, 0)], it_sep="married"),
     {0: dict(ny_household_credit=0, ny_care_credit=0, ny_eitc=0, ny_escc=0, ny_itemizes=False)},
     {0: (_NL(1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0), 0, 1, None, 0, (384615, 100, 100)),
      1: (_NL(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0), 0, 0, None, 1, None)},
     [(0, {0: {"line1": 1}}, "ny", -2), (0, {}, "ny", -60), (1, {}, "ny", (0, "EXACT", "BALANCED", "NONE")),
      (1, {0: {"line1": 1}}, "ny", 0)],
     {0: {"line1": 1}, 1: {"line1": 0}}),
    ("N18", st_input("joint", "NY", [("NY", 130000), ("NJ", 50000)], (), {"interest": 3500}),
     {0: dict(ny_household_credit=0, ny_care_credit=0, ny_eitc=0, ny_escc=0, ny_itemizes=False, ny_resident_credit=2049)},
     {0: (_NL(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0), 350000, 0, None, 0, None)},
     [(0, {}, "ny", (458, "EXACT", "INCREASE", "NONE")), (0, {}, "nj", 1139)],
     {0: {"line1": 0}, 1: {"rate": None}}),
    ("N19", st_input("joint", "NJ", [("NY", 180000), ("NY", 90000)], [(3, None), (9, None), (12, None)],
                     {"childcare": 12000, "propertyTax": 16000, "mortgageInterest": 30000}),
     {0: dict(ny_household_credit=0, ny_care_credit=0, ny_eitc=0, ny_escc=0, ny_itemizes=True, ny_deduction=34500)},
     {0: (_NL(3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 18), 0, 21, None, 0, (692308, 180, 180))},
     [(0, {0: {"line1": 21}}, "ny", 523), (0, {0: {"line1": 14}}, "ny", 32), (0, {0: {"line1": 13}}, "ny", -47),
      (0, {}, "ny", -1078)],
     {0: {"line1": 13}}),
)
for _nm, _x, _vals, _ws, _probes, _boxes in ST_CASES:
    _r0 = ref.compute(copy.deepcopy(_x))
    for _r, _want in _vals.items():
        _v = _st_vals(_r0, _x, _r)
        checkeq("21.11 %s return %d values V" % (_nm, _r), {k: _v[k] for k in _want}, _want)
    _got, _info = st_search(_x)
    for _r, (_L, _q, _W1, _W2, _carrier, _z) in _ws.items():
        _o = _info[_r]
        checkeq("21.11 %s return %d worksheet lines 6 to 18" % (_nm, _r), {k: _o["L"][k] for k in range(6, 19)}, _L)
        checkeq("21.11 %s return %d q, W1, W2" % (_nm, _r), (_o["q"], _o["W1"], _o["W2"]), (_q, _W1, _W2))
        if _carrier is not None or _o["carrier"] is not None:
            check("21.11 %s return %d carrier" % (_nm, _r), _o["carrier"], _carrier)
        if _z is not None:
            checkeq("21.11 %s return %d g, Z1, Z2" % (_nm, _r), _o["Z"], _z)
    for _r, _bx, _j, _want in _probes:
        _b = st_bal(st_call(_x, _bx), _r, _j)
        checkeq("21.11 %s %s(%s) return %d" % (_nm, _j, _bx, _r), _b if isinstance(_want, tuple) else _b[0], _want)
    checkeq("21.11 %s written boxes (21.3.3 steps 17, 18; 21.3.4 step 22)" % _nm, _got, _boxes)

# =====================================================================================================================
# Spec 22: New York State tax as a fixed percent of pay. Worked cases 19 to 30 (22.11, 22.11.1) on whole households;
# every expected number is copied from the spec text. Then the invariants NF1 to NF8 (22.7) and each flatBlockedBy code.
# =====================================================================================================================
def nf_hh(status, sps, home="NJ", **kw):
    inp = {"year": 2027, "filingStatus": status, "home": home, "spouses": copy.deepcopy(sps), "dependents": []}
    if len(inp["spouses"]) == 1:
        inp["spouses"].append({"workState": "none", "salary": 0})
    inp.update(kw)
    return inp


def nf_run(inp):
    return ref.compute(copy.deepcopy(inp))


def nf_ny(r, k=0):
    return r["nextYearPlan"]["returns"][k]["ny"]


def nf_obj(t, i):
    return [f for f in t["people"] if f["spouse"] == i][0]


def nf_check(name, t, i, tax, flat, **fl):
    for k, v in tax.items():
        checkeq("22.11 %s ny %s" % (name, k), t[k], v)
    o = nf_obj(t, i)
    for k, v in flat.items():
        checkeq("22.11 %s flat %s" % (name, k), o["flat"][k], v)
    for k, v in fl.items():
        checkeq("22.11 %s spouse %d %s" % (name, i, k), o[k], v)


def nf_strip(inp):
    x = copy.deepcopy(inp)
    for s in x["spouses"]:
        if isinstance(s.get("nextYear"), dict):
            s["nextYear"].pop("nyFlat", None)
    return x


NF_KEYS = ("percentNow", "decimals", "step", "priorWithheld", "priorBase", "base", "baseGap", "nowKnown", "takenOutNow",
           "target", "percentWrite", "takenOutAfter")
C19 = nf_hh("single", [{"workState": "NY", "salary": 200000, "nextYear": {
    "priorSalary": 200000, "priorWithheld": {"ny": 10890}, "nyFlat": {"on": True, "percent": 5.5}}}])
NF_CASES = {}

# ---------------- case 19: one New York job, pay unchanged
_r = nf_run(C19)
NF_CASES["case 19"] = (C19, _r)
nf_check("case 19", nf_ny(_r), 0,
         dict(status="INCREASE", route="FLAT", reason="NONE", tax=11136, projected=10890, balance=246, balanceAfter=-150,
              tolerance=198, flatBlockedBy=None, flatBlockedSpouse=None, exactBlockedBy=None, simpleBlockedBy=None),
         dict(percentNow=55000, decimals=1, step=1000, priorWithheld=1089000, priorBase=19800000, base=19800000, baseGap=0,
              takenOutNow=1089000, target=1113600, percentWrite=57000, takenOutAfter=1128600),
         line="NY_FLAT_PERCENT", share=246, add=0, current=None, write=None)
check("22.11 case 19 F(5.6%) below G", ref.nf_amount(56000, 19800000) < 1113600, True)
checkeq("22.11 case 19 flat keys", tuple(nf_obj(nf_ny(_r), 0)["flat"].keys()), NF_KEYS)

# ---------------- case 20: a raise
_x = copy.deepcopy(C19)
_x["spouses"][0]["salary"] = 220000
_r = nf_run(_x)
NF_CASES["case 20"] = (_x, _r)
nf_check("case 20", nf_ny(_r), 0, dict(status="INCREASE", route="FLAT", tax=12296, projected=11979, balance=317,
                                      balanceAfter=-119, tolerance=218),
         dict(base=21780000, takenOutNow=1197900, target=1229600, percentWrite=57000, takenOutAfter=1241460))
check("22.11 case 20 F(5.6%)", ref.nf_amount(56000, 21780000), 1219680)

# ---------------- case 21: two decimals, the two readings differ
C21 = nf_hh("single", [{"workState": "NY", "salary": 210000, "k401": 10000, "nextYear": {
    "priorSalary": 200000, "priorWithheld": {"ny": 9975}, "nyFlat": {"on": True, "percent": 5.25, "priorPreTax": 10000}}}])
_r = nf_run(C21)
NF_CASES["case 21"] = (C21, _r)
nf_check("case 21", nf_ny(_r), 0, dict(status="INCREASE", route="FLAT", tax=11136, projected=10474, balance=662,
                                      balanceAfter=-16, tolerance=20),
         dict(percentNow=52500, decimals=2, step=100, priorWithheld=997500, base=19950000, baseGap=50000,
              takenOutNow=1047375, target=1113575, percentWrite=55900, takenOutAfter=1115205))
check("22.11 case 21 F(5.58%)", ref.nf_amount(55800, 19950000), 1113210)
check("22.11 case 21 P9 gap dollars", -(-55900 * 50000 // 100000000), 28)

# ---------------- case 22: joint, one New York job on the percent, one on the tables
C22 = nf_hh("joint", [
    {"workState": "NY", "salary": 150000, "nextYear": {"priorSalary": 150000,
                                                      "nyFlat": {"on": True, "percent": 5, "priorWithheld": 7200}}},
    {"workState": "NY", "salary": 100000, "nextYear": {"priorSalary": 100000, "paychecks": 26, "w4": {"status": "joint"},
                                                      "it2104": {"status": "married", "line1": 0}}}])
check("22.11 case 22 nysPaycheck spouse 2", ref.nys_paycheck(2027, 384615, 26, "married", 0, 0, 10000)["total"], 18346)
_r = nf_run(C22)
NF_CASES["case 22"] = (C22, _r)
nf_check("case 22", nf_ny(_r), 0, dict(status="INCREASE", route="EXACT", tax=13569, projected=11970, balance=1599,
                                      balanceAfter=-1281, tolerance=1440, exactBlockedBy=None, flatBlockedBy=None),
         dict(percentNow=50000, decimals=0, step=10000, priorWithheld=720000, base=14400000, takenOutNow=720000,
              target=879900, percentWrite=70000, takenOutAfter=1008000), share=1599)
checkeq("22.11 case 22 spouse 2 line 3 unchanged", (nf_obj(nf_ny(_r), 1)["line"], nf_obj(nf_ny(_r), 1)["write"],
                                                   "flat" in nf_obj(nf_ny(_r), 1)), ("NONE", None, False))
check("22.11 case 22 F(6%)", ref.nf_amount(60000, 14400000), 864000)
_x = copy.deepcopy(C22)
_x["spouses"][0]["nextYear"]["nyFlat"]["percentDecimals"] = 2
_r = nf_run(_x)
NF_CASES["case 22 (5.00)"] = (_x, _r)
nf_check("case 22 (5.00)", nf_ny(_r), 0, dict(status="INCREASE", balanceAfter=-14, tolerance=15),
         dict(decimals=2, step=100, percentWrite=61200, takenOutAfter=881280))
check("22.11 case 22 (5.00) F(6.11%)", ref.nf_amount(61100, 14400000), 879840)

# ---------------- case 23: this year's tax for that person is missing (rewritten 2026-12-17, Flat percent 8: the pay
# base replaces the retired FLAT_WITHHELD_MISSING)
_x = copy.deepcopy(C22)
del _x["spouses"][0]["nextYear"]["nyFlat"]["priorWithheld"]
_x["spouses"][0]["nextYear"]["priorWithheld"] = {"ny": 12000}
_r = nf_run(_x)
NF_CASES["case 23"] = (_x, _r)
nf_check("case 23", nf_ny(_r), 0, dict(status="INCREASE", route="EXACT", reason="NONE", tax=13569, projected=12270,
                                      balance=1299, balanceAfter=-201, tolerance=1500, exactBlockedBy=None,
                                      exactBlockedSpouse=None, simpleBlockedBy=None, flatBlockedBy=None,
                                      flatBlockedSpouse=None),
         dict(percentNow=50000, decimals=0, step=10000, priorWithheld=None, priorBase=None, base=15000000, baseGap=0,
              nowKnown=True, takenOutNow=750000, target=879900, percentWrite=60000, takenOutAfter=900000),
         share=1299, line="NY_FLAT_PERCENT")
check("22.11 case 23 F(5%)", ref.nf_amount(50000, 15000000), 750000)
_x = copy.deepcopy(C19)
del _x["spouses"][0]["nextYear"]["priorWithheld"]
_r = nf_run(_x)
NF_CASES["case 23 (single)"] = (_x, _r)
nf_check("case 23 (single)", nf_ny(_r), 0, dict(status="INCREASE", route="FLAT", tax=11136, projected=11000, balance=136,
                                               balanceAfter=-64, tolerance=200, flatBlockedBy=None, flatBlockedSpouse=None),
         dict(percentNow=55000, decimals=1, priorWithheld=None, priorBase=None, base=20000000, baseGap=0, nowKnown=True,
              takenOutNow=1100000, target=1113600, percentWrite=56000, takenOutAfter=1120000))
check("22.11 case 23 (single) F(5.5%) below G", ref.nf_amount(55000, 20000000) < 1113600, True)

# ---------------- case 24: too high a percent, lowered
_x = copy.deepcopy(C19)
_x["spouses"][0]["nextYear"]["nyFlat"]["percent"] = 7
_x["spouses"][0]["nextYear"]["priorWithheld"]["ny"] = 13860
_r = nf_run(_x)
NF_CASES["case 24"] = (_x, _r)
nf_check("case 24", nf_ny(_r), 0, dict(status="DECREASE", route="FLAT", projected=13860, balance=-2724, balanceAfter=-744,
                                      tolerance=1980),
         dict(base=19800000, takenOutNow=1386000, target=1113600, percentWrite=60000, takenOutAfter=1188000),
         share=-2724, line="NY_FLAT_PERCENT")
check("22.11 case 24 F(5%)", ref.nf_amount(50000, 19800000), 990000)

# ---------------- 22.11.1: worked cases with a blank percent (added 2026-12-17, Flat percent 8). Every output key.
NF_TAX_DEFAULTS = dict(reason="NONE", exactBlockedBy=None, exactBlockedSpouse=None, simpleBlockedBy=None, flatBlockedBy=None,
                       flatBlockedSpouse=None, readingGap=0, directPayment=0, dueDate=None)
NF_BLANK = dict(percentNow=None, decimals=1, step=1000, priorBase=None, baseGap=0)


def nf_full(name, t, tax, people):
    """Every key of the ny TaxNext (people included) equals the spec's worked numbers."""
    want = dict(NF_TAX_DEFAULTS, **tax)
    checkeq("22.11 %s ny keys" % name, sorted(k for k in t if k != "people"), sorted(want))
    for k, v in want.items():
        checkeq("22.11 %s ny %s" % (name, k), t[k], v)
    checkeq("22.11 %s people" % name, [f["spouse"] for f in t["people"]], [f["spouse"] for f in people])
    for got, f in zip(t["people"], people):
        w = dict(dict(add=0, current=None, write=None), **f)
        if "flat" in w:
            checkeq("22.11 %s spouse %d flat keys" % (name, f["spouse"]), tuple(got["flat"].keys()), NF_KEYS)
        checkeq("22.11 %s spouse %d keys" % (name, f["spouse"]), sorted(got), sorted(w))
        for k, v in w.items():
            checkeq("22.11 %s spouse %d %s" % (name, f["spouse"], k), got[k], v)


# case 25: blank percent, this year's tax known, pay unchanged
C25 = nf_hh("single", [{"workState": "NY", "salary": 200000, "nextYear": {
    "priorSalary": 200000, "priorWithheld": {"ny": 10890}, "nyFlat": {"on": True, "priorPreTax": 0}}}])
_r = nf_run(C25)
NF_CASES["case 25"] = (C25, _r)
nf_full("case 25", nf_ny(_r), dict(status="INCREASE", route="FLAT", tax=11136, projected=10890, balance=246,
                                   balanceAfter=-64, tolerance=200),
        [dict(spouse=0, line="NY_FLAT_PERCENT", share=246, paychecks=0, flat=dict(
            NF_BLANK, priorWithheld=1089000, base=20000000, nowKnown=True, takenOutNow=1089000, target=1113600,
            percentWrite=56000, takenOutAfter=1120000))])
check("22.11 case 25 F(5.5%) below G", ref.nf_amount(55000, 20000000) < 1113600, True)

# case 26: blank percent, a raise, and less taken out before tax
C26 = nf_hh("single", [{"workState": "NY", "salary": 210000, "k401": 10000, "nextYear": {
    "priorSalary": 200000, "priorWithheld": {"ny": 10890}, "nyFlat": {"on": True, "priorPreTax": 15000}}}])
_r = nf_run(C26)
NF_CASES["case 26"] = (C26, _r)
nf_full("case 26", nf_ny(_r), dict(status="DECREASE", route="FLAT", tax=11136, projected=11773, balance=-637,
                                   balanceAfter=-64, tolerance=200),
        [dict(spouse=0, line="NY_FLAT_PERCENT", share=-637, paychecks=0, flat=dict(
            NF_BLANK, priorWithheld=1089000, base=20000000, nowKnown=True, takenOutNow=1177297, target=1113597,
            percentWrite=56000, takenOutAfter=1120000))])

# case 27: blank percents, this year's tax unknown (joint, two New York jobs, both on a percent)
C27 = nf_hh("joint", [
    {"workState": "NY", "salary": 150000, "nextYear": {"priorSalary": 150000, "paychecks": 26, "priorWithheld": {"ny": 12000},
                                                      "nyFlat": {"on": True, "priorPreTax": 0}}},
    {"workState": "NY", "salary": 100000, "nextYear": {"priorSalary": 100000, "paychecks": 26,
                                                      "nyFlat": {"on": True, "priorPreTax": 0}}}])
_r = nf_run(C27)
NF_CASES["case 27"] = (C27, _r)
_fl27 = dict(NF_BLANK, priorWithheld=None, nowKnown=False, takenOutNow=None, percentWrite=55000)
nf_full("case 27", nf_ny(_r), dict(status="INCREASE", route="FLAT", tax=13569, projected=0, balance=13569,
                                   balanceAfter=-181, tolerance=250),
        [dict(spouse=0, line="NY_FLAT_PERCENT", share=8141, paychecks=26,
              flat=dict(_fl27, base=15000000, target=814100, takenOutAfter=825000)),
         dict(spouse=1, line="NY_FLAT_PERCENT", share=5428, paychecks=26,
              flat=dict(_fl27, base=10000000, target=542800, takenOutAfter=550000))])

# case 28: one typed, one blank (joint, both on a percent)
C28 = copy.deepcopy(C27)
C28["spouses"][0]["nextYear"]["nyFlat"].update(percent=5, priorWithheld=7200)
_r = nf_run(C28)
NF_CASES["case 28"] = (C28, _r)
nf_full("case 28", nf_ny(_r), dict(status="INCREASE", route="FLAT", tax=13569, projected=7200, balance=6369,
                                   balanceAfter=-551, tolerance=1540),
        [dict(spouse=0, line="NY_FLAT_PERCENT", share=3821, paychecks=26, flat=dict(
            percentNow=50000, decimals=0, step=10000, priorWithheld=720000, priorBase=14400000, base=14400000, baseGap=0,
            nowKnown=True, takenOutNow=720000, target=1102100, percentWrite=80000, takenOutAfter=1152000)),
         dict(spouse=1, line="NY_FLAT_PERCENT", share=2548, paychecks=26, flat=dict(
             NF_BLANK, priorWithheld=None, base=10000000, nowKnown=False, takenOutNow=None, target=254800,
             percentWrite=26000, takenOutAfter=260000))])

# case 29: a blank percent next to a table job on the exact route, and variants (a), (b), (b) with (a)
C29 = copy.deepcopy(C22)
C29["spouses"][0]["nextYear"]["nyFlat"] = {"on": True, "priorPreTax": 0}
C29["spouses"][0]["nextYear"]["priorWithheld"] = {"ny": 12000}
_r = nf_run(C29)
NF_CASES["case 29"] = (C29, _r)
_sp29 = dict(spouse=1, line="NONE", share=0, paychecks=26)
nf_full("case 29", nf_ny(_r), dict(status="INCREASE", route="EXACT", tax=13569, projected=4770, balance=8799,
                                   balanceAfter=-51, tolerance=150),
        [dict(spouse=0, line="NY_FLAT_PERCENT", share=8799, paychecks=0, flat=dict(
            NF_BLANK, priorWithheld=None, base=15000000, nowKnown=False, takenOutNow=None, target=879900,
            percentWrite=59000, takenOutAfter=885000)), _sp29])
_x = copy.deepcopy(C29)
_x["spouses"][0]["nextYear"]["nyFlat"]["priorWithheld"] = 7200
_r = nf_run(_x)
NF_CASES["case 29 (a)"] = (_x, _r)
nf_full("case 29 (a)", nf_ny(_r), dict(status="INCREASE", route="EXACT", tax=13569, projected=11970, balance=1599,
                                       balanceAfter=-51, tolerance=150),
        [dict(spouse=0, line="NY_FLAT_PERCENT", share=1599, paychecks=0, flat=dict(
            NF_BLANK, priorWithheld=720000, base=15000000, nowKnown=True, takenOutNow=720000, target=879900,
            percentWrite=59000, takenOutAfter=885000)), _sp29])
_x = copy.deepcopy(C29)
del _x["spouses"][1]["nextYear"]["it2104"]
_r = nf_run(_x)
NF_CASES["case 29 (b)"] = (_x, _r)
nf_full("case 29 (b)", nf_ny(_r), dict(status="NO_PLAN", route="NONE", tax=13569, projected=None, balance=None,
                                       balanceAfter=None, tolerance=0, exactBlockedBy="FORMS_MISSING", exactBlockedSpouse=1,
                                       flatBlockedBy="FLAT_WITHHELD_NEEDED", flatBlockedSpouse=0),
        [dict(spouse=0, line="NONE", share=0, paychecks=0, flat=dict(
            NF_BLANK, priorWithheld=None, base=15000000, nowKnown=False, takenOutNow=None, target=None,
            percentWrite=None, takenOutAfter=None)), _sp29])
_x["spouses"][0]["nextYear"]["nyFlat"]["priorWithheld"] = 7200
_r = nf_run(_x)
NF_CASES["case 29 (b) with (a)"] = (_x, _r)
nf_full("case 29 (b) with (a)", nf_ny(_r), dict(status="INCREASE", route="SIMPLE", tax=13569, projected=12000, balance=1569,
                                                balanceAfter=-81, tolerance=150, exactBlockedBy="FORMS_MISSING",
                                                exactBlockedSpouse=1),
        [dict(spouse=0, line="NY_FLAT_PERCENT", share=1569, paychecks=0, flat=dict(
            NF_BLANK, priorWithheld=720000, base=15000000, nowKnown=True, takenOutNow=720000, target=876900,
            percentWrite=59000, takenOutAfter=885000)), _sp29])

# case 30: a refund under one step (step 6d), and balance 0 on a blank-percent return
C30 = copy.deepcopy(C26)
C30["spouses"][0]["nextYear"]["nyFlat"]["priorPreTax"] = 5000
_r = nf_run(C30)
NF_CASES["case 30"] = (C30, _r)
nf_full("case 30", nf_ny(_r), dict(status="OVER_WITHHELD", reason="UNDER_A_STEP", route="FLAT", tax=11136, projected=11169,
                                   balance=-33, balanceAfter=-64, tolerance=200),
        [dict(spouse=0, line="NY_FLAT_PERCENT", share=-33, paychecks=0, flat=dict(
            NF_BLANK, priorWithheld=1089000, base=20000000, nowKnown=True, takenOutNow=1116923, target=1113623,
            percentWrite=56000, takenOutAfter=1120000))])
_x = copy.deepcopy(C25)
_x["spouses"][0]["nextYear"]["priorWithheld"]["ny"] = 11136
_r = nf_run(_x)
NF_CASES["case 30 (balance 0)"] = (_x, _r)
nf_full("case 30 (balance 0)", nf_ny(_r), dict(status="OVER_WITHHELD", reason="UNDER_A_STEP", route="FLAT", tax=11136,
                                               projected=11136, balance=0, balanceAfter=-64, tolerance=200),
        [dict(spouse=0, line="NY_FLAT_PERCENT", share=0, paychecks=0, flat=dict(
            NF_BLANK, priorWithheld=1113600, base=20000000, nowKnown=True, takenOutNow=1113600, target=1113600,
            percentWrite=56000, takenOutAfter=1120000))])
_x["spouses"][0]["nextYear"]["nyFlat"]["percent"] = 5.6
_r = nf_run(_x)
NF_CASES["case 30 (typed 5.6%)"] = (_x, _r)
nf_full("case 30 (typed 5.6%)", nf_ny(_r), dict(status="BALANCED", route="FLAT", tax=11136, projected=11136, balance=0,
                                                balanceAfter=0, tolerance=199),
        [dict(spouse=0, line="NONE", share=0, paychecks=0, flat=dict(
            percentNow=56000, decimals=1, step=1000, priorWithheld=1113600, priorBase=19885714, base=19885714, baseGap=0,
            nowKnown=True, takenOutNow=1113600, target=None, percentWrite=None, takenOutAfter=1113600))])

# ---------------- each flatBlockedBy code (22.5.1) and the cleaning warnings (22.3)
def nf_variant(flat=None, ny=None, sp=None, base=C19):
    x = copy.deepcopy(base)
    if flat is not None:
        x["spouses"][0]["nextYear"]["nyFlat"].update(flat)
    if ny is not None:
        x["spouses"][0]["nextYear"].update(ny)
    if sp is not None:
        x["spouses"][0].update(sp)
    return x


_T1 = "Spouse 1"
# retired 2026-12-17 (Flat percent 8): a blank percent and a typed percent with W blank both plan on the pay base
for _nm, _x, _want in (
        ("percent blank", nf_variant({"percent": None}), (1113600, 56000, 1089000)),
        ("own withheld not a number", nf_variant({"priorWithheld": "x"}, {"priorWithheld": {}}), (1113600, 56000, None))):
    _r = nf_run(_x)
    _t = nf_ny(_r)
    _o = nf_obj(_t, 0)["flat"]
    checkeq("22.5.1 %s plans (retired code)" % _nm, (_t["status"], _t["route"], _t["flatBlockedBy"], _o["base"],
                                                     (_o["target"], _o["percentWrite"], _o["priorWithheld"])),
            ("INCREASE", "FLAT", None, 20000000, _want))
    NF_CASES["retired " + _nm] = (_x, _r)
checkeq("22.3 own withheld not a number warning", nf_run(nf_variant({"priorWithheld": "x"}, {"priorWithheld": {}}))["nextYearPlan"]["warnings"],
        [_T1 + " next-year nyFlat.priorWithheld is not a number; left blank."])
for _nm, _x, _code, _warn in (
        ("percent blank, decimals invalid", nf_variant({"percent": "", "percentDecimals": 7}), "FLAT_ENTRY_INVALID",
         [_T1 + " next-year nyFlat.percentDecimals is not valid; that form is not used."]),
        ("percent blank, decimals 1.5", nf_variant({"percent": None, "percentDecimals": 1.5}), "FLAT_ENTRY_INVALID",
         [_T1 + " next-year nyFlat.percentDecimals is not valid; that form is not used."]),
        ("percent blank, decimals string", nf_variant({"percent": None, "percentDecimals": "2"}), "FLAT_ENTRY_INVALID",
         [_T1 + " next-year nyFlat.percentDecimals is not valid; that form is not used."]),
        ("percent blank, next pay 0", nf_variant({"percent": None}, sp={"salary": 0}), "FLAT_BASE_UNKNOWN", []),
        ("percent blank, pre-tax takes all pay", nf_variant({"percent": None}, sp={"k401": 200000}), "FLAT_BASE_UNKNOWN", []),
        ("percent 101", nf_variant({"percent": 101}), "FLAT_ENTRY_INVALID",
         [_T1 + " next-year nyFlat.percent is not valid; that form is not used."]),
        ("percent -1", nf_variant({"percent": -1}), "FLAT_ENTRY_INVALID",
         [_T1 + " next-year nyFlat.percent is not valid; that form is not used."]),
        ("percent 5 decimals", nf_variant({"percent": 5.12345}), "FLAT_ENTRY_INVALID",
         [_T1 + " next-year nyFlat.percent is not valid; that form is not used."]),
        ("percent string", nf_variant({"percent": "5.5"}), "FLAT_ENTRY_INVALID",
         [_T1 + " next-year nyFlat.percent is not valid; that form is not used."]),
        ("decimals below typed", nf_variant({"percent": 5.25, "percentDecimals": 1}), "FLAT_ENTRY_INVALID",
         [_T1 + " next-year nyFlat.percentDecimals is not valid; that form is not used."]),
        ("decimals 5", nf_variant({"percentDecimals": 5}), "FLAT_ENTRY_INVALID",
         [_T1 + " next-year nyFlat.percentDecimals is not valid; that form is not used."]),
        ("own withheld negative", nf_variant({"priorWithheld": -5}), "FLAT_BASE_UNKNOWN",
         [_T1 + " next-year nyFlat.priorWithheld was negative; set to 0."]),
        ("percent 0", nf_variant({"percent": 0}), "FLAT_BASE_UNKNOWN", []),
        ("priorSalary blank", nf_variant(ny={"priorSalary": None}), "FLAT_BASE_UNKNOWN", []),
        ("prior pay 0", nf_variant(ny={"priorSalary": 0}), "FLAT_BASE_UNKNOWN", []),
        ("next pay 0 gives B' = 0", nf_variant(ny={"priorSalary": 200000}, sp={"salary": 0}), "FLAT_BASE_UNKNOWN", []),
        ("pre-tax not a number", nf_variant({"priorPreTax": "x", "percent": 0}), "FLAT_BASE_UNKNOWN",
         [_T1 + " next-year nyFlat.priorPreTax is not a number; left blank."]),
        ("percent 0.0001 of a tiny base", nf_variant({"percent": 0.0001, "priorWithheld": 0.01}, {"priorWithheld": {}}),
         "FLAT_ABOVE_ALL_PAY", [])):
    _r = nf_run(_x)
    _t = nf_ny(_r)
    checkeq("22.5.1 %s code" % _nm, (_t["status"], _t["route"], _t["flatBlockedBy"], _t["flatBlockedSpouse"]),
            ("NO_PLAN", "NONE", _code, 0))
    checkeq("22.3 %s warnings" % _nm, sorted(_r["nextYearPlan"]["warnings"]), sorted(_warn))
    NF_CASES["code " + _nm] = (_x, _r)
# check 5: the table part on the simple route, the flat W above the household total (joint, both New York jobs)
_x = copy.deepcopy(C22)
_x["spouses"][1]["nextYear"] = {"priorSalary": 100000, "paychecks": 26}
_x["spouses"][0]["nextYear"]["priorWithheld"] = {"ny": 7000}
_r = nf_run(_x)
checkeq("22.5.1 check 5 code", (nf_ny(_r)["status"], nf_ny(_r)["flatBlockedBy"], nf_ny(_r)["flatBlockedSpouse"],
                                nf_ny(_r)["exactBlockedBy"], nf_ny(_r)["simpleBlockedBy"]),
        ("NO_PLAN", "FLAT_WITHHELD_ABOVE_TOTAL", None, "FORMS_MISSING", None))
_x["spouses"][0]["nextYear"]["priorWithheld"] = {"ny": 12000}
_r = nf_run(_x)
NF_CASES["simple table part"] = (_x, _r)
_t = nf_ny(_r)
checkeq("22.5.2 simple table part route", (_t["route"], _t["flatBlockedBy"]), ("SIMPLE", None))
check("22.5.2 simple C_table = prior - W", _t["projected"], (1200000 - 720000 + nf_obj(_t, 0)["flat"]["takenOutNow"] + 50) // 100)
# table part with no route: NO_PLAN, flatBlockedBy null
_x["spouses"][0]["nextYear"]["priorWithheld"] = {}
_r = nf_run(_x)
checkeq("22.5.1 table part blocked", (nf_ny(_r)["status"], nf_ny(_r)["flatBlockedBy"], nf_ny(_r)["simpleBlockedBy"]),
        ("NO_PLAN", None, "PRIOR_WITHHELD_BLANK"))
# 22.4.1 rule 2 does not apply at a New York home when the spouse works in New Jersey (ny optional for the spouse)
_x = nf_hh("joint", [{"workState": "NY", "salary": 120000, "nextYear": {"priorSalary": 120000, "priorWithheld": {"ny": 6000},
                                                                         "nyFlat": {"on": True, "percent": 5}}},
                     {"workState": "NJ", "salary": 50000, "nextYear": {"priorSalary": 50000}}], home="NY")
# (2026-12-17: W blank, table part SIMPLE (the spouse has no forms), so check 5a, not the retired FLAT_WITHHELD_MISSING)
checkeq("22.4.1 rule 2 needs the only R/O person", (nf_ny(nf_run(_x))["flatBlockedBy"], nf_ny(nf_run(_x))["flatBlockedSpouse"],
                                                    nf_ny(nf_run(_x))["route"]), ("FLAT_WITHHELD_NEEDED", 0, "NONE"))
# UNDER_A_STEP: a refund smaller than one step (case 19 with W one step's worth above the tax)
_x = nf_variant({"percent": 5.6}, {"priorWithheld": {"ny": 11140}})
_r = nf_run(_x)
NF_CASES["under a step"] = (_x, _r)
_t = nf_ny(_r)
checkeq("22.5.3 UNDER_A_STEP", (_t["status"], _t["reason"], _t["balanceAfter"] == _t["balance"],
                                nf_obj(_t, 0)["flat"]["percentWrite"], nf_obj(_t, 0)["line"]),
        ("OVER_WITHHELD", "UNDER_A_STEP", True, None, "NONE"))
# BALANCED
_x = nf_variant({"percent": 5.568}, {"priorWithheld": {"ny": 11136}})
_r = nf_run(_x)
NF_CASES["balanced"] = (_x, _r)
_t = nf_ny(_r)
checkeq("22.5.3 BALANCED", (_t["status"], _t["balanceAfter"], nf_obj(_t, 0)["flat"]["target"],
                            nf_obj(_t, 0)["flat"]["takenOutAfter"] == nf_obj(_t, 0)["flat"]["takenOutNow"]),
        ("BALANCED", 0, None, True))
# two flat people, joint: the split (16.7.4 with 20.5.3's weights), separate own amounts
_x = nf_hh("joint", [
    {"workState": "NY", "salary": 150000, "nextYear": {"priorSalary": 140000, "nyFlat": {"on": True, "percent": 5.5, "priorWithheld": 7000}}},
    {"workState": "NY", "salary": 90000, "nextYear": {"priorSalary": 90000, "nyFlat": {"on": True, "percent": 4.25, "priorWithheld": 3500}}}],
    withholdingPlan={"extraShareA": 0.3})
_r = nf_run(_x)
NF_CASES["two flat people"] = (_x, _r)
_t = nf_ny(_r)
checkeq("22.5.3 two flat people shares sum", sum(f["share"] for f in _t["people"]), _t["balance"])
check("22.5.3 two flat people share A", abs(nf_obj(_t, 0)["share"]), (2 * abs(_t["balance"]) * 3000 + 10000) // 20000)
checkeq("22.5.3 two flat people route", _t["route"], "FLAT")

# ---------------- NF1: off changes nothing (on false, missing, "yes", 1; nyFlat not an object; a New Jersey worker)
for _nm, (_x, _r) in list(NF_CASES.items()):
    _s = nf_run(nf_strip(_x))
    for _off in (False, "yes", 1, None):
        _y = copy.deepcopy(_x)
        for _sp in _y["spouses"]:
            if isinstance(_sp.get("nextYear"), dict) and isinstance(_sp["nextYear"].get("nyFlat"), dict):
                _sp["nextYear"]["nyFlat"]["on"] = _off
        checkeq("22.7 NF1 %s on=%r" % (_nm, _off), json.dumps(nf_run(_y), default=str), json.dumps(_s, default=str))
    # NF7: every other TaxNext identical, every output outside nextYearPlan identical
    for _k, _ret in enumerate(_r["nextYearPlan"]["returns"]):
        for _j in ("fed", "nyc", "yonkers", "nj"):
            checkeq("22.7 NF7 %s %s" % (_nm, _j), _ret[_j], _s["nextYearPlan"]["returns"][_k][_j])
    _a, _b = dict(_r), dict(_s)
    _a.pop("nextYearPlan")
    _b.pop("nextYearPlan")
    checkeq("22.7 NF7 %s outside the plan" % _nm, json.dumps(_a, default=str), json.dumps(_b, default=str))
_x = copy.deepcopy(C19)
_x["spouses"][0]["nextYear"]["nyFlat"] = "on"
checkeq("22.7 NF1 nyFlat not an object", json.dumps(nf_run(_x), default=str), json.dumps(nf_run(nf_strip(C19)), default=str))
_x = nf_hh("single", [{"workState": "NJ", "salary": 90000, "nextYear": {"priorSalary": 90000, "nyFlat": {"on": True, "percent": 5}}}])
checkeq("22.7 NF1 New Jersey worker never read", json.dumps(nf_run(_x), default=str), json.dumps(nf_run(nf_strip(_x)), default=str))


# ---------------- NF2, NF3 on every case above
def nf_bounds(name, t):
    """22.7 NF2 and NF3 as restated 2026-12-17 (Flat percent 8)."""
    flats = [f for f in t["people"] if "flat" in f]
    blank = [f["flat"]["percentNow"] is None for f in flats]
    allk = all(f["flat"]["target"] is not None and f["flat"]["target"] > 0 for f in flats)
    st, ba, bal, tol = t["status"], t["balanceAfter"], t["balance"], t["tolerance"]
    if st != "NO_PLAN":
        check("22.7 NF2 %s balanceAfter <= 0" % name, ba <= 0, True)
    if st == "INCREASE":
        check("22.7 NF2 %s increase" % name, -tol <= ba <= 0, True)
    if st == "DECREASE":
        check("22.7 NF2 %s decrease" % name, bal < ba <= 0 and (not allk or -ba <= tol), True)
    if st == "BALANCED":
        check("22.7 NF2 %s balanced" % name, ba, 0)
    if st == "OVER_WITHHELD":
        checkeq("22.7 NF2 %s over reason" % name, t["reason"], "UNDER_A_STEP")
        if not any(blank):
            check("22.7 NF2 %s under a step" % name, ba == bal < 0, True)
        else:
            check("22.7 NF2 %s under a step, blank percent" % name,
                  ba <= bal <= 0 and (not (all(blank) and allk) or -ba <= tol), True)
    for f in flats:
        o = f["flat"]
        if o["percentNow"] is None and o["decimals"] is not None:
            check("22.7 NF3 %s spouse %d blank percent written iff planned" % (name, f["spouse"]),
                  o["percentWrite"] is not None, st != "NO_PLAN")
        if o["percentWrite"] is None:
            continue
        ok = o["takenOutAfter"] >= o["target"] and o["takenOutAfter"] == ref.nf_amount(o["percentWrite"], o["base"])
        if o["percentWrite"] >= o["step"]:
            ok = ok and ref.nf_amount(o["percentWrite"] - o["step"], o["base"]) < o["target"]
        check("22.7 NF3 %s spouse %d smallest percent" % (name, f["spouse"]), ok, True)


def nf_typed_back(x, r):
    """22.7 NF8: type each blank-percent person's percentWrite back with its decimals; returns the rerun or None."""
    y = copy.deepcopy(x)
    for k, ret in enumerate(r["nextYearPlan"]["returns"]):
        for f in ret["ny"]["people"]:
            if "flat" in f:
                o = f["flat"]
                q = D(o["percentWrite"]) / 10000
                y["spouses"][f["spouse"]]["nextYear"]["nyFlat"].update(
                    percent=float(q.quantize(D(1).scaleb(-o["decimals"]))), percentDecimals=o["decimals"])
    return nf_run(y)


def nf_eight(name, x, r):
    for k, ret in enumerate(r["nextYearPlan"]["returns"]):
        t = ret["ny"]
        fl = [f["flat"] for f in t.get("people", []) if "flat" in f]
        if not fl or t["status"] == "NO_PLAN" or not all(o["percentNow"] is None and o["decimals"] is not None and
                                                          o["priorWithheld"] is None for o in fl):
            continue
        t2 = nf_typed_back(x, r)["nextYearPlan"]["returns"][k]["ny"]
        ok = (t2["status"] != "NO_PLAN" and t2["tax"] == t["tax"] and t2["balance"] == t["balanceAfter"] and
              t2["status"] != "INCREASE" and
              [f["flat"]["base"] for f in t2["people"] if "flat" in f] == [o["base"] for o in fl])
        check("22.7 NF8 %s return %d typed back" % (name, k), ok, True)


for _nm, (_x, _r) in NF_CASES.items():
    nf_bounds(_nm, nf_ny(_r))
    nf_eight(_nm, _x, _r)
check("22.7 NF8 ran on case 27", nf_ny(nf_typed_back(C27, NF_CASES["case 27"][1]))["balance"], -181)
check("22.7 NF8 ran on case 29", nf_ny(nf_typed_back(C29, NF_CASES["case 29"][1]))["balance"], -51)

# ---------------- NF4: monotone. More deduction (lower T) never gives a higher percent; a higher percent with the same W
# never gives a lower one; F nondecreasing in q.
_prev = None
for _mi in (0, 5000, 10000, 20000, 40000, 80000):
    _r = nf_run(dict(C19, mortgageInterest=_mi))
    _o = nf_obj(nf_ny(_r), 0)["flat"]
    _q = _o["percentWrite"] if _o["percentWrite"] is not None else _o["percentNow"]
    if _prev is not None:
        check("22.7 NF4 deduction %d: T and q" % _mi, nf_ny(_r)["tax"] <= _prev[0] and _q <= _prev[1], True)
    _prev = (nf_ny(_r)["tax"], _q)
_prev = None
for _pc in (3, 4.5, 5, 5.5, 6, 7.5, 9):
    _r = nf_run(nf_variant({"percent": _pc, "percentDecimals": 1}))
    _o = nf_obj(nf_ny(_r), 0)["flat"]
    _q = _o["percentWrite"] if _o["percentWrite"] is not None else _o["percentNow"]
    if _prev is not None:
        check("22.7 NF4 percent %s: q" % _pc, _q >= _prev, True)
    _prev = _q
for _base in (C25, C27, C29):
    _prev = None
    for _mi in (0, 5000, 10000, 20000, 40000, 80000):
        _r = nf_run(dict(_base, mortgageInterest=_mi))
        _q = [f["flat"]["percentWrite"] for f in nf_ny(_r)["people"] if "flat" in f]
        if _prev is not None:
            check("22.7 NF4 blank percent deduction %d: T and q" % _mi,
                  nf_ny(_r)["tax"] <= _prev[0] and all(a <= b for a, b in zip(_q, _prev[1])), True)
        _prev = (nf_ny(_r)["tax"], _q)
check("22.7 NF4 F nondecreasing", all(ref.nf_amount(q, 19800003) <= ref.nf_amount(q + 1, 19800003) for q in range(0, 1000000, 997)), True)

# ---------------- NF5: pay and amounts before tax unchanged: base = priorBase, F(p) is W or W - 1 cents
for _pc, _w in ((5.5, 10890), (5.25, 10001.37), (3.3333, 7777.77), (7, 14000.01), (100, 200000), (0.0125, 25)):
    _r = nf_run(nf_variant({"percent": _pc}, {"priorWithheld": {"ny": _w}}))
    _o = nf_obj(nf_ny(_r), 0)["flat"]
    check("22.7 NF5 percent %s W %s" % (_pc, _w), _o["base"] == _o["priorBase"] and _o["priorWithheld"] - _o["takenOutNow"] in (0, 1), True)
_x = copy.deepcopy(C21)
_x["spouses"][0]["salary"] = 200000
_o = nf_obj(nf_ny(nf_run(_x)), 0)["flat"]
check("22.7 NF5 with amounts before tax", (_o["base"], _o["priorBase"], _o["baseGap"], _o["takenOutNow"]), (19000000, 19000000, 0, 997500))

for _w in (10890, 1, 12345.67, 0.01, 199999.99):
    _x = copy.deepcopy(C25)
    _x["spouses"][0]["nextYear"]["priorWithheld"]["ny"] = _w
    _o = nf_obj(nf_ny(nf_run(_x)), 0)["flat"]
    checkeq("22.7 NF5 blank percent W %s" % _w, (_o["base"], _o["takenOutNow"], _o["nowKnown"]),
          (20000000, int(D(str(_w)) * 100), True))
# ---------------- NF6: swap (joint) and separate
_x = NF_CASES["two flat people"][0]
_y = copy.deepcopy(_x)
_y["spouses"] = [_y["spouses"][1], _y["spouses"][0]]
_y["withholdingPlan"] = {"extraShareA": 0.7}
_a, _b = nf_ny(nf_run(_x)), nf_ny(nf_run(_y))
checkeq("22.7 NF6 swap tax level", {k: v for k, v in _a.items() if k != "people"}, {k: v for k, v in _b.items() if k != "people"})
checkeq("22.7 NF6 swap people", sorted([dict(f, spouse=1 - f["spouse"]) for f in _a["people"]], key=lambda f: f["spouse"]),
        sorted(_b["people"], key=lambda f: f["spouse"]))
_x = copy.deepcopy(C22)
_y = copy.deepcopy(C22)
_y["spouses"] = [_y["spouses"][1], _y["spouses"][0]]
_a, _b = nf_ny(nf_run(_x)), nf_ny(nf_run(_y))
checkeq("22.7 NF6 swap case 22", ({k: v for k, v in _a.items() if k != "people"}, sorted([dict(f, spouse=1 - f["spouse"]) for f in _a["people"]], key=lambda f: f["spouse"])),
        ({k: v for k, v in _b.items() if k != "people"}, sorted(_b["people"], key=lambda f: f["spouse"])))
_sep = nf_hh("separate", [C19["spouses"][0], {"workState": "NY", "salary": 80000, "nextYear": {
    "priorSalary": 80000, "priorWithheld": {"ny": 4000}, "nyFlat": {"on": True, "percent": 4.75}}}], home="NY")
_r = nf_run(_sep)
for _k in (0, 1):
    _y = copy.deepcopy(_sep)
    _y["spouses"][1 - _k]["nextYear"]["nyFlat"] = {"on": True, "percent": 9.5, "priorWithheld": 1}
    check("22.7 NF6 separate return %d depends only on its spouse" % _k,
          nf_run(_y)["nextYearPlan"]["returns"][_k] == _r["nextYearPlan"]["returns"][_k], True)
    nf_bounds("separate return %d" % _k, _r["nextYearPlan"]["returns"][_k]["ny"])

# Spec section 13 PC1 and PC2: the stored payroll rates tie to the printed yearly maximums, in exact integer cents
# (a rate is an integer over 1,000,000; cents = floor((rate_ppm x amount_cents + 500,000) / 1,000,000)).
def _pc_ppm(rate):
    x = D(str(rate)) * 1000000
    assert x == x.to_integral_value(), rate
    return int(x)


def _pc_cents(rate, dollars):
    c = D(str(dollars)) * 100
    assert c == c.to_integral_value(), dollars
    return (_pc_ppm(rate) * int(c) + 500000) // 1000000


# PC1: Form NJ-2450 line 3 columns A, B, C (research/02 section 3, research/33 E29, E34, E35); no 2027 form yet
for _y, (_a, _b, _c) in ((2025, (18402, 38042, 54582)), (2026, (19040, 32509, 39353))):
    _p = ref.PARAMS[_y]
    check("PC1 %d NJ-2450 column A, UI + WF on the base" % _y,
          _pc_cents(ref.COMMON["nj_ui_rate"], _p["nj_ui_base"]) + _pc_cents(ref.COMMON["nj_wf_rate"], _p["nj_ui_base"]), _a)
    check("PC1 %d NJ-2450 column B, disability on the base" % _y, _pc_cents(_p["nj_tdi_rate"], _p["nj_tdi_fli_base"]), _b)
    check("PC1 %d NJ-2450 column C, family leave on the base" % _y, _pc_cents(_p["nj_fli_rate"], _p["nj_tdi_fli_base"]), _c)
# PC2: NY paid family leave maximum = rate x NYSAWW x 52 (research/02 section 4, research/34 Y35, Y36, Y61);
# NY disability maximum = 52 weeks x 0.60 (WCL 209, research/34 Y25). Every year the reference has.
_PC2_AWW = {2025: D("1757.19"), 2026: D("1833.63"), 2027: D("1922.25")}
check("PC2 the reference's years are the years with an average weekly wage", sorted(ref.PARAMS) == sorted(_PC2_AWW), True)
for _y in sorted(ref.PARAMS):
    _p = ref.PARAMS[_y]
    check("PC2 %d nyPflMax = cents(nyPflRate x AWW x 52)" % _y,
          int(D(str(_p["ny_pfl_max"])) * 100), _pc_cents(_p["ny_pfl_rate"], _PC2_AWW[_y] * 52))
    check("PC2 %d nyDblAnnualMax = 52 x 0.60" % _y, int(D(str(ref.COMMON["ny_dbl_max"])) * 100), 52 * 60)

# ---------------- spec section 24: federal scholarship credit. Expected credits are the ones stated in 24.8. ----------------
SCH_KEY = "fed_scholarship_credit"
SCH_MOVES = {SCH_KEY, "fed_total_tax", "total_tax", "take_home", "effective_rate", "fed_withheld", "fed_balance"}
SCH_ONLY_2027 = "%s scholarship gift is not counted: the federal scholarship credit starts in 2027."
SCH_ABOVE = "%s scholarship gift above $1,700; only $1,700 counts for the federal scholarship credit."


def sch_in(status, spouses, gifts, deps=(), year=2027, **kw):
    """spouses: (workState, salary) pairs; gifts: one per spouse, None = key absent."""
    sps = [dict({"workState": w, "salary": x}, **({} if g is None else {"scholarshipGift": g}))
           for (w, x), g in zip(spouses, gifts)]
    return dict({"year": year, "filingStatus": status, "home": "NJ", "spouses": sps,
                 "dependents": [{"age": a} for a in deps]}, **kw)


def sch_strip(inp):
    out = copy.deepcopy(inp)
    for x in out["spouses"]:
        x.pop("scholarshipGift", None)
    return out


def sch_bytes(r):
    return json.dumps(r, default=str)


def sch_places(r):
    return [r["values"]] + [x["values"] for x in r.get("returns", [])]


def sch_case(name, inp, credits, warn=()):
    """credits: household, then one per return for separate. Checks the credit, the added warnings and invariants 3, 4."""
    r, r0 = ref.compute(copy.deepcopy(inp)), ref.compute(sch_strip(inp))
    checkeq("SCH %s credit" % name, [v.get(SCH_KEY) for v in sch_places(r)], list(credits))
    checkeq("SCH %s warnings added" % name, [w for w in r["warnings"] if w not in r0["warnings"]], list(warn))
    checkeq("SCH %s warnings kept" % name, [w for w in r["warnings"] if w in r0["warnings"]], r0["warnings"])
    check("SCH %s same itemize choice" % name,
          [v["fed_itemizes"] for v in sch_places(r)] == [v["fed_itemizes"] for v in sch_places(r0)], True)
    for n, (v, v0, c) in enumerate(zip(sch_places(r), sch_places(r0), credits)):
        check("SCH %s place %d fed_total_tax falls by the credit" % (name, n), v0["fed_total_tax"] - v["fed_total_tax"], c)
        check("SCH %s place %d total_tax falls by the credit" % (name, n), v0["total_tax"] - v["total_tax"], c)
        check("SCH %s place %d take_home rises by the credit" % (name, n), v["take_home"] - v0["take_home"], c)
        moves = SCH_MOVES if c else {SCH_KEY}
        checkeq("SCH %s place %d nothing else moves" % (name, n), {k: x for k, x in v.items() if k not in moves},
                {k: x for k, x in v0.items() if k not in moves})
    return r, r0


for _y, _m in ((2025, None), (2026, None), (2027, 1700)):
    checkeq("SCH 24.1 maximum %d" % _y, ref.PARAMS[_y]["scholarship_credit_max"], _m)
SCH_PAIR = [("NY", 150000), ("NY", 100000)]
sch_case("case 1", sch_in("joint", SCH_PAIR, (1700, 1700)), [3400])
sch_case("case 2", sch_in("joint", SCH_PAIR, (3400, 0)), [1700], [SCH_ABOVE % "Spouse 1"])
sch_case("case 3", sch_in("joint", [("NY", 250000), ("none", 0)], (1700, 1700)), [3400])
sch_case("case 4", sch_in("single", [("NY", 100000)], (1000.50,)), [1001])
_i = sch_in("single", [("NY", 100000), ("NY", 50000)], (None, 1700))
check("SCH case 5 the other spouse's gift is not read", sch_bytes(ref.compute(_i)) == sch_bytes(ref.compute(sch_strip(_i))), True)
sch_case("case 6", sch_in("separate", SCH_PAIR, (1700, 500)), [2200, 1700, 500])
_r = ref.compute(sch_in("single", [("NY", 22000)], (1700,)))["values"]
check("SCH case 7 the tax is above 0 and below the gift", 0 < _r["fed_regular_tax"] < 1700, True)
check("SCH case 7 credit = regular tax", _r[SCH_KEY], _r["fed_regular_tax"])
check("SCH case 7 fed_total_tax", _r["fed_total_tax"], 0)
_r, _ = sch_case("case 8", sch_in("joint", [("NY", 60000), ("none", 0)], (1700, 1700), deps=(5, 8)), [0])
check("SCH case 8 the child credit uses all the tax", _r["values"]["fed_ctc_nonrefundable"], _r["values"]["fed_regular_tax"])
sch_case("case 9", sch_in("joint", SCH_PAIR, (1700, None), year=2026), [0], [SCH_ONLY_2027 % "Spouse 1"])
_i = sch_in("joint", SCH_PAIR, (-5, None))
_r, _r0 = ref.compute(_i), ref.compute(sch_strip(_i))
checkeq("SCH case 10 negative warning", sorted(_r["warnings"]),
        sorted(_r0["warnings"] + ["Spouse 1 scholarship gift was negative; set to 0"]))
checkeq("SCH case 10 values, no key", _r["values"], _r0["values"])

# 24.2 to 24.4 edges: each limit is per person, cents add up before the one rounding, the key is on both separate returns
sch_case("both above", sch_in("joint", SCH_PAIR, (1700.01, 5000)), [3400], [SCH_ABOVE % "Spouse 1", SCH_ABOVE % "Spouse 2"])
sch_case("at the maximum", sch_in("single", [("NY", 100000)], (1700,)), [1700])
sch_case("cents of two people round once", sch_in("joint", SCH_PAIR, (100.30, 100.30)), [201])
sch_case("separate, only Spouse 2 gives", sch_in("separate", SCH_PAIR, (None, 900)), [900, 0, 900])
sch_case("below half a dollar still shows the key", sch_in("single", [("NY", 100000)], (0.40,)), [0])
sch_case("hoh, child credit first", sch_in("hoh", [("NY", 100000)], (1700,), deps=(5,)), [1700])
sch_case("with a donation, which the rerun keeps apart", sch_in("joint", SCH_PAIR, (1700, 1700), donations=30000,
                                                                 propertyTax=15000, mortgageInterest=20000), [3400])
# separate: Spouse 2's own return owes nothing, and the credit never moves to Spouse 1's, which owes a lot
_r = ref.compute(sch_in("separate", [("NY", 300000), ("none", 0)], (None, 1700), interest=1000000,
                        allocation={"investmentShareA": 1}))
checkeq("SCH no tax on the giver's return, no credit", [v[SCH_KEY] for v in sch_places(_r)], [0, 0, 0])

# Invariants 1, 2 and 5, over statuses, homes and years
for _st in ("joint", "single", "hoh", "separate"):
    for _hm in ("NJ", "NY", "NYC", "Yonkers"):
        _kw = {"deps": (4, 15), "home": _hm, "interest": 3000, "donations": 4000, "propertyTax": 9000}
        _tag = "%s %s" % (_st, _hm)
        for _yr in (2025, 2026, 2027):
            _base = sch_bytes(ref.compute(sch_in(_st, SCH_PAIR, (None, None), year=_yr, **_kw)))
            for _g in ((0, 0), (0.0, None), (None, 0), ("", ""), ("", 0)):
                check("SCH inv 1 %s %d %s" % (_tag, _yr, _g),
                      sch_bytes(ref.compute(sch_in(_st, SCH_PAIR, _g, year=_yr, **_kw))) == _base, True)
            _nul = sch_in(_st, SCH_PAIR, (None, None), year=_yr, **_kw)       # sch_in leaves the key out for None
            for _x in _nul["spouses"]:
                _x["scholarshipGift"] = None
            check("SCH inv 1 %s %d null" % (_tag, _yr), sch_bytes(ref.compute(_nul)) == _base, True)
        _two = _st in ("joint", "separate")
        for _yr in (2025, 2026):                                         # above the maximum: still only SG1
            sch_case("inv 2 %s %d" % (_tag, _yr), sch_in(_st, SCH_PAIR, (5000, 800), year=_yr, **_kw),
                     [0, 0, 0] if _st == "separate" else [0],
                     [SCH_ONLY_2027 % t for t in ("Spouse 1", "Spouse 2")[:2 if _two else 1]])
        sch_case("inv 3 %s" % _tag, sch_in(_st, SCH_PAIR, (1200, 800), **_kw),
                 {"separate": [2000, 1200, 800], "joint": [2000]}.get(_st, [1200]))
    if _st == "joint":
        for _pr, _g in ((SCH_PAIR, (1700, 300.25)), ([("NY", 250000), ("none", 0)], (None, 1700)),
                        ([("NJ", 90000), ("NY", 120000)], (2500, 40)), ([("NY", 36000), ("none", 0)], (1700, 1))):
            _a, _b = (ref.compute(sch_in("joint", _p, _q))["values"] for _p, _q in ((_pr, _g), (_pr[::-1], _g[::-1])))
            _hh = [k for k in _a if not k.endswith(("_a", "_b"))]
            checkeq("SCH inv 5 swap %s %s" % (_pr, _g), {k: _a[k] for k in _hh}, {k: _b[k] for k in _hh})

# 24.3: the credit is part of the tax the separate pair rule compares. Without the gift both take the standard deduction;
# there Spouse 2 owes less than the gift, so part of the credit would be lost, and itemizing becomes cheaper.
_i = sch_in("separate", [("NY", 150000), ("NY", 17500)], (None, 1700), mortgageInterest=11750,
            allocation={"mortgageShareA": 1})
_r, _r0 = ref.compute(_i), ref.compute(sch_strip(_i))
checkeq("SCH pair rule choices", [_r0["detail"]["pairChoice"]["federal"], _r["detail"]["pairChoice"]["federal"]], ["standard", "itemize"])
_std = _r0["values"]["fed_total_tax"] - min(1700, _r0["returns"][1]["values"]["fed_regular_tax"])
check("SCH pair rule picks the lower tax after the credit", _r["values"]["fed_total_tax"] < _std < _r0["values"]["fed_total_tax"], True)

print("PASS %d  FAIL %d  XFAIL %d  XPASS %d" % (len(PASS), len(FAIL), len(XFAIL), len(XPASS)))
for f in FAIL:
    print("FAIL  " + f)
for f in XFAIL:
    print("XFAIL " + f)
for f in XPASS:
    print("XPASS " + f)
sys.exit(1 if FAIL or XPASS else 0)
