"""Scenario matrix (research file 06 Part C, extended; S73+ added in the second round with payroll HSA, spec: Wage definitions).
Writes out/scenarios_<year>.json in the engine contract for 2025 and 2026.
Year constants below are only used to place a household on a boundary; the tools compute everything themselves.
usage: scenarios.py            (writes both years)"""
import json, os

STD = {2025: 31500, 2026: 32200}            # federal standard deduction MFJ (to land on table boundaries)
SSB = {2025: 176100, 2026: 184500}         # Social Security wage base
SALT_T = {2025: 500000, 2026: 505000}      # SALT phase-down threshold
QD0 = {2025: 96700, 2026: 98900}            # top of the 0% capital gain rate, MFJ (I1040 QDCGT worksheet line 6)
QD20 = {2025: 600050, 2026: 613700}        # top of the 15% rate, MFJ (worksheet line 13)
HSA_FAM = {2025: 8550, 2026: 8750}           # HSA family limit (spec: Year parameters, hsa)
HSA_SELF = {2025: 4300, 2026: 4400}
DCFSA = {2025: 5000, 2026: 7500}


def sp(state="none", salary=0, k401=0, health=0, hsa=0, age55=False):
    r = {"workState": state, "salary": salary, "k401": k401, "healthPremiums": health,
         "withheld": {"fed": None, "ny": None, "nj": None}}
    if hsa or age55: r.update(hsa=hsa, age55=age55)
    return r


def kids(*ages):
    out = []
    for a in ages:
        if isinstance(a, str):  # "19s" = full-time student
            out.append({"age": int(a[:-1]), "student": True})
        else:
            out.append({"age": a, "student": False})
    return out


def S(sid, desc, a, b=None, deps=(), childcare=0, dcfsa=(0, 0), interest=0, ordDiv=0, qualDiv=0, st=0, lt=0,
      don=0, ptax=0, mort=0, cov=None):
    extra = {"hsaCoverage": cov} if cov else {}
    return dict(id=sid, desc=desc, input={**extra,
        "spouses": [a, b or sp()], "dcfsa": {"amount": dcfsa[0], "spouse": dcfsa[1]}, "dependents": kids(*deps),
        "childcare": childcare, "interest": interest, "ordDividends": ordDiv, "qualDividends": qualDiv,
        "stGains": st, "ltGains": lt, "donations": don, "propertyTax": ptax, "mortgageInterest": mort})


def matrix(y):
    d = STD[y] - 31500  # shift for 2026 boundaries
    return [
        S("S01", "40k NY one earner, no kids (all three tax tables)", sp("NY", 40000)),
        S("S02", "40k NY, kids 2 and 5 (ACTC limit, EITC)", sp("NY", 40000), deps=(2, 5)),
        S("S03", "60k NY, kid 3, $500 donation (2026 non-itemizer deduction)", sp("NY", 60000), deps=(3,), don=500),
        S("S04", "65k NY + 35k NJ + $490 interest (GIT-3W Example 6 analog)", sp("NY", 65000), sp("NJ", 35000), interest=490),
        S("S05a", "NY/NY, kid 1, NY taxable 64,999", sp("NY", 41025), sp("NY", 41024), deps=(1,)),
        S("S05b", "NY/NY, kid 1, NY taxable 65,000", sp("NY", 41025), sp("NY", 41025), deps=(1,)),
        S("S06a", "NY one earner, federal taxable 99,950", sp("NY", 131450 + d)),
        S("S06b", "NY one earner, federal taxable 100,000", sp("NY", 131500 + d)),
        S("S07a", "NJ one earner, NJ taxable 98,000 (exact $50 multiple)", sp("NJ", 100000)),
        S("S07b", "NJ one earner, NJ taxable 74,100 (NJ 70-80k table bracket)", sp("NJ", 76100)),
        S("S08a", "NJ one earner, NJ taxable 99,999", sp("NJ", 101999)),
        S("S08b", "NJ one earner, NJ taxable 100,000", sp("NJ", 102000)),
        S("S09a", "NY AGI 107,650", sp("NY", 107650)),
        S("S09b", "NY AGI 107,651", sp("NY", 107651)),
        S("S10", "120k NY (NY worksheet 1 partial phase-in)", sp("NY", 120000)),
        S("S11", "NY AGI 157,650 (worksheet 1 flat)", sp("NY", 157650)),
        S("S12", "75k NY + 75k NY, kids 6, 9, $1k donation", sp("NY", 75000), sp("NY", 75000), deps=(6, 9), don=1000),
        S("S13", "75k NY + 75k NJ, kids 6, 9, $1k donation", sp("NY", 75000), sp("NJ", 75000), deps=(6, 9), don=1000),
        S("S14", "200k NY, kids 8, 5", sp("NY", 200000), deps=(8, 5)),
        S("S15", "180k NY + 80k NJ, kids 8, 5, $5k donation", sp("NY", 180000), sp("NJ", 80000), deps=(8, 5), don=5000),
        S("S16", "125k NY + 125k NY (combined 250k)", sp("NY", 125000), sp("NY", 125000)),
        S("S17", "NY earner at the SS wage base", sp("NY", SSB[y])),
        S("S18", "200k NY + NJ at SS wage base, kid 1", sp("NY", 200000), sp("NJ", SSB[y]), deps=(1,)),
        S("S19", "300k NY + 100k NY, kids 2/7/12, itemizer", sp("NY", 300000), sp("NY", 100000), deps=(2, 7, 12), don=20000, ptax=15000),
        S("S20", "250k NY + 150,050 NJ, kids 4/10 (CTC phase-out by $50)", sp("NY", 250000), sp("NJ", 150050), deps=(4, 10)),
        S("S21", "250k NY + 200k NY, kids 10/14 (partial CTC phase-out)", sp("NY", 250000), sp("NY", 200000), deps=(10, 14)),
        S("S22a", "NY taxable 323,200", sp("NY", 339250)),
        S("S22b", "NY taxable 323,201", sp("NY", 339251)),
        S("S23", "MAGI exactly at SALT phase-down start, kid 3", sp("NY", SALT_T[y] - 100000), sp("NJ", 100000), deps=(3,), don=10000, ptax=12000),
        S("S24", "600k NY, kids 1/4/9/16, SALT floor", sp("NY", 600000), deps=(1, 4, 9, 16), don=50000, ptax=20000),
        S("S25", "550k NY, kid 2, mid SALT phase-down", sp("NY", 550000), deps=(2,), don=30000, ptax=18000),
        S("S26", "500k NJ only (no NY, no COJ)", sp("NJ", 500000)),
        S("S27", "spouse B only, 150k NJ, kid 2", sp("none", 0), sp("NJ", 150000), deps=(2,)),
        S("S28", "750k NY + 250k NJ, kid 1, big donation", sp("NY", 750000), sp("NJ", 250000), deps=(1,), don=100000, ptax=25000),
        S("S29", "1M NY, kids 5/11, NJ top-up", sp("NY", 1000000), deps=(5, 11), don=100000, ptax=25000),
        S("S30", "1.5M NY + 500k NJ, dependent 17 (ODC)", sp("NY", 1500000), sp("NJ", 500000), deps=(17,), don=200000, ptax=30000),
        S("S31", "2M NY, no kids", sp("NY", 2000000)),
        S("S32", "NY taxable 2,155,351 (worksheet 4)", sp("NY", 2171401)),
        S("S33", "200k NY, kid 2, $60k donation (itemizer)", sp("NY", 200000), deps=(2,), don=60000, ptax=15000),
        S("S34", "90k NY, kids 0/2/4/15", sp("NY", 90000), deps=(0, 2, 4, 15)),
        S("S35", "100k NY, dependent 18 student", sp("NY", 100000), deps=("18s",)),
        S("S36", "60k NJ + 50k NJ, kids 1/3, childcare 8k", sp("NJ", 60000), sp("NJ", 50000), deps=(1, 3), childcare=8000),
        S("S37", "45k NY, kids 2/6/10, childcare 3k (EITC)", sp("NY", 45000), deps=(2, 6, 10), childcare=3000),
        S("S38", "30k NY + 20k NJ, kids 4/7, childcare 4k (EITC, NJ credits)", sp("NY", 30000), sp("NJ", 20000), deps=(4, 7), childcare=4000),
        S("S39", "40k NJ, kids 0/1, childcare 2k (NJ CTC)", sp("NJ", 40000), deps=(0, 1), childcare=2000),
        S("S40", "120k NY + 80k NY, 401k, health, DCFSA 5k, kids 2/5, childcare 12k",
          sp("NY", 120000, 23500, 3000), sp("NY", 80000, 10000, 3000), deps=(2, 5), childcare=12000, dcfsa=(5000, 0)),
        S("S41", "150k NY + 90k NJ, 401k, DCFSA on B, kid 4, childcare 6k",
          sp("NY", 150000, 20000, 2400), sp("NJ", 90000, 10000, 2400), deps=(4,), childcare=6000, dcfsa=(5000, 1)),
        S("S42", "100k NJ + 60k NJ, 401k, kid 8, childcare 4k", sp("NJ", 100000, 15000), sp("NJ", 60000), deps=(8,), childcare=4000),
        S("S43", "250k NY, investments (NIIT)", sp("NY", 250000), interest=5000, ordDiv=15000, qualDiv=12000, st=5000, lt=40000),
        S("S44", "400k NY + 300k NY, large investments, itemizer", sp("NY", 400000), sp("NY", 300000), interest=20000, ordDiv=60000,
          qualDiv=50000, lt=200000, don=50000, ptax=25000, mort=30000),
        S("S45", "150k NY + 100k NJ, LT gains 100k (QDCGT, NIIT)", sp("NY", 150000), sp("NJ", 100000), ordDiv=12000, qualDiv=10000, lt=100000),
        S("S46", "80k NJ + 60k NY, small investments, kids 1/6, childcare 5k", sp("NJ", 80000), sp("NY", 60000), deps=(1, 6), childcare=5000,
          interest=2000, ordDiv=3000, qualDiv=2000, lt=5000),
        S("S47", "1M NY, LT gains 500k, big donation", sp("NY", 1000000), ordDiv=120000, qualDiv=100000, lt=500000, don=300000, ptax=30000),
        S("S48", "350k NY + 250k NJ, ptax 25k, mortgage 40k, LT 50k (AMT probe)", sp("NY", 350000), sp("NJ", 250000), deps=(3, 6),
          lt=50000, qualDiv=5000, ordDiv=5000, ptax=25000, mort=40000, don=5000),
        S("S49", "90k NY, LT 60k + qualified dividends 20k (0% bracket)", sp("NY", 90000), ordDiv=20000, qualDiv=20000, lt=60000),
        S("S50", "50k NY, kids 3/5, interest 12k (EIC investment limit)", sp("NY", 50000), deps=(3, 5), interest=12000),
        S("S51", "300k NY, mortgage 25k, ptax 14k, donation 8k", sp("NY", 300000), mort=25000, ptax=14000, don=8000),
        S("S52", "175k NY + 125k NJ, kids 1/3/5/8, childcare 15k, DCFSA, 401k",
          sp("NY", 175000, 23500, 4000), sp("NJ", 125000, 12000, 4000), deps=(1, 3, 5, 8), childcare=15000, dcfsa=(5000, 0)),
        S("S53", "1.2M NJ only, donation 50k, ptax 30k", sp("NJ", 1200000), don=50000, ptax=30000),
        S("S54", "800k NY + 400k NJ, kids 12/15, investments, itemizer", sp("NY", 800000), sp("NJ", 400000), deps=(12, 15),
          interest=30000, ordDiv=40000, qualDiv=30000, lt=150000, don=25000, ptax=28000, mort=20000),
        S("S55", "45k NY + 40k NY, kids 2/4, childcare 9k", sp("NY", 45000), sp("NY", 40000), deps=(2, 4), childcare=9000),
        S("S56", "spouse A none, 70k NY on B, kid 1, childcare 3k", sp("none", 0), sp("NY", 70000), deps=(1,), childcare=3000),
        S("S57", "110k NY + 110k NY, dependents 19s/21s/16", sp("NY", 110000), sp("NY", 110000), deps=("19s", "21s", 16)),
        S("S58", "40k NY + 25k NJ, kids 0/1/3, childcare 6k (EITC)", sp("NY", 40000), sp("NJ", 25000), deps=(0, 1, 3), childcare=6000),
        S("S59", "350k NY + 250k NJ, kid 9, itemizer near SALT floor", sp("NY", 350000), sp("NJ", 250000), deps=(9,), don=15000, ptax=20000, mort=18000),
        S("S60", "520k NY, ptax 18k, donation 10k", sp("NY", 520000), ptax=18000, don=10000),
        S("S61", "95k NY + 95k NJ, short-term gains 10k", sp("NY", 95000), sp("NJ", 95000), st=10000, interest=1500),
        S("S62", "250k NJ + 250k NJ (NJ 500k bracket)", sp("NJ", 250000), sp("NJ", 250000), deps=(7,)),
        S("S63", "1.8M NY, donation 500k, ptax 40k, interest 50k (2026 floor, 37% limit)", sp("NY", 1800000), interest=50000, don=500000, ptax=40000, mort=25000),
        S("S64", "130k NY, DCFSA 5k with no child (forfeited)", sp("NY", 130000), dcfsa=(5000, 0)),
        S("S65", "65k NY + 0, kid 12, childcare 3k, mortgage 9k, ptax 9k, donation 2.5k", sp("NY", 65000), deps=(12,), childcare=3000,
          mort=9000, ptax=9000, don=2500),
        S("S66", "160k NJ + 140k NY, kids 3/14, ptax 12k, mortgage 22k, donation 9k", sp("NJ", 160000), sp("NY", 140000, 23500),
          deps=(3, 14), ptax=12000, mort=22000, don=9000),
        S("S67", "42k NJ + 0, kids 1/2/4 (NJ CTC, EITC, NJ care)", sp("NJ", 42000), deps=(1, 2, 4), childcare=5000),
        S("S68", "85k NY + 0, interest 3k, ordinary div 4k (none qualified)", sp("NY", 85000), interest=3000, ordDiv=4000),
        S("S69", "1.1M NY + 900k NY, kids 6/9, investments 200k LT", sp("NY", 1100000), sp("NY", 900000), deps=(6, 9), lt=200000,
          qualDiv=20000, ordDiv=25000, don=60000, ptax=35000, mort=15000),
        S("S70", "260k NJ + 0, kid 10, LT 30k", sp("NJ", 260000), deps=(10,), lt=30000, qualDiv=3000, ordDiv=3000),
        S("S71", "300k NY, LT gains 1M, ptax 20k (AMT)", sp("NY", 300000), lt=1000000, ptax=20000, mort=10000),
        S("S72", "200k NJ + 150k NY, LT 600k, qualified div 50k (AMT probe)", sp("NJ", 200000), sp("NY", 150000), deps=(4,),
          lt=600000, ordDiv=50000, qualDiv=50000, ptax=15000),
    ] + extra(y)


KIDS = [(), (4,), (4, 8), (2, 6, 10), (1, 5, 9, 14)]


def extra(y):
    """S73+: second round (payroll HSA added). Same households every year except boundary placement."""
    t, std, fam, slf = [], STD[y], HSA_FAM[y], HSA_SELF[y]
    # low income, EIC with 0-4 children (NJ-only on even rows so NJ tax is compared without the NY credit)
    n = 73
    for i, w in enumerate([12000, 22000, 32000, 45000, 58000]):
        for k in range(5):
            st = "NJ" if i % 2 == 0 else "NY"
            t.append(S(f"S{n}", f"{w // 1000}k {st}, {k} children (EIC)", sp(st, w), deps=KIDS[k])); n += 1
    rows = [
        ("two earners 15k NY + 15k NJ, kids 3/7 (EIC)", dict(a=sp("NY", 15000), b=sp("NJ", 15000), deps=(3, 7))),
        ("two earners 25k NJ + 20k NJ, kids 1/4/9 (EIC, NJ CTC)", dict(a=sp("NJ", 25000), b=sp("NJ", 20000), deps=(1, 4, 9), childcare=3000)),
        # federal Tax Table / Tax Computation Worksheet switch at taxable income $100,000, NJ-only
        ("NJ one earner, federal taxable 99,999", dict(a=sp("NJ", 99999 + std))),
        ("NJ one earner, federal taxable 100,000", dict(a=sp("NJ", 100000 + std))),
        ("NJ + NJ, kid 6, federal taxable 100,001", dict(a=sp("NJ", 60000), b=sp("NJ", 40001 + std), deps=(6,))),
        # capital gain rate edges (taxable income at the top of the 0% and 15% rates, +/- $1)
        ("LT 20k, taxable at top of 0% rate - 1", dict(a=sp("NJ", QD0[y] - 1 + std - 20000), lt=20000)),
        ("LT 20k, taxable at top of 0% rate", dict(a=sp("NJ", QD0[y] + std - 20000), lt=20000)),
        ("LT 20k, taxable at top of 0% rate + 1", dict(a=sp("NJ", QD0[y] + 1 + std - 20000), lt=20000)),
        ("LT 100k, taxable at top of 15% rate - 1", dict(a=sp("NJ", QD20[y] - 1 + std - 100000), lt=100000)),
        ("LT 100k, taxable at top of 15% rate", dict(a=sp("NJ", QD20[y] + std - 100000), lt=100000)),
        ("LT 100k, taxable at top of 15% rate + 1", dict(a=sp("NJ", QD20[y] + 1 + std - 100000), lt=100000)),
        ("qualified dividends 30k straddling the 0% rate top", dict(a=sp("NY", QD0[y] + 10000 + std - 30000), ordDiv=30000, qualDiv=30000)),
        ("qualified dividends 8k + ST gains 6k + LT 4k, 120k NJ", dict(a=sp("NJ", 120000), ordDiv=10000, qualDiv=8000, st=6000, lt=4000)),
        # itemizers at the state and local tax cap
        ("180k NJ only, ptax 12k, mortgage 20k, donation 5k (SALT cap)", dict(a=sp("NJ", 180000), ptax=12000, mort=20000, don=5000)),
        ("200k NY + 100k NJ, ptax 15k, mortgage 25k, kids 5/9 (SALT cap)", dict(a=sp("NY", 200000), b=sp("NJ", 100000), deps=(5, 9), ptax=15000, mort=25000, don=3000)),
        ("95k NY + 0, ptax 11k, mortgage 14k (itemize vs standard)", dict(a=sp("NY", 95000), ptax=11000, mort=14000, don=1500)),
        # Additional Medicare and investment surtax
        ("190k NY + 190k NJ (Additional Medicare under-withheld)", dict(a=sp("NY", 190000), b=sp("NJ", 190000))),
        ("260k NJ + interest 20k (NIIT)", dict(a=sp("NJ", 260000), interest=20000)),
        ("244k NY + 0, interest 3k, div 3k (NIIT straddle)", dict(a=sp("NY", 244000), interest=3000, ordDiv=3000, qualDiv=2000)),
        ("400k NJ only + ord div 30k, ptax 22k", dict(a=sp("NJ", 400000), ordDiv=30000, qualDiv=25000, ptax=22000, mort=12000)),
        # AMT
        ("250k NY + 150k NJ, ptax 25k, mortgage 30k, kids 2/5/8 (AMT probe)", dict(a=sp("NY", 250000), b=sp("NJ", 150000), deps=(2, 5, 8), ptax=25000, mort=30000)),
        ("450k NJ only, ptax 35k (AMT probe)", dict(a=sp("NJ", 450000), ptax=35000, mort=20000)),
        ("200k NY, LT 400k, ptax 20k (AMT)", dict(a=sp("NY", 200000), lt=400000, ptax=20000, mort=15000)),
        ("180k NY + 160k NY, ptax 30k, mortgage 35k, kids 1/3/6/9 (AMT probe)", dict(a=sp("NY", 180000), b=sp("NY", 160000), deps=(1, 3, 6, 9), ptax=30000, mort=35000)),
        # childcare credit with and without a dependent care account
        ("70k NJ + 50k NJ, kid 4, childcare 6k, no FSA", dict(a=sp("NJ", 70000), b=sp("NJ", 50000), deps=(4,), childcare=6000)),
        ("70k NJ + 50k NJ, kid 4, childcare 6k, FSA 5k on B", dict(a=sp("NJ", 70000), b=sp("NJ", 50000), deps=(4,), childcare=6000, dcfsa=(5000, 1))),
        ("140k NY + 60k NJ, kids 2/7, childcare 14k, FSA at limit", dict(a=sp("NY", 140000), b=sp("NJ", 60000), deps=(2, 7), childcare=14000, dcfsa=(DCFSA[y], 0))),
        ("35k NJ + 15k NY, kids 3/5, childcare 4k, FSA 2k", dict(a=sp("NJ", 35000), b=sp("NY", 15000), deps=(3, 5), childcare=4000, dcfsa=(2000, 0))),
        # wages over the Social Security cap
        ("NY one earner at SS wage base + 1", dict(a=sp("NY", SSB[y] + 1))),
        ("NJ + NJ both over the SS wage base", dict(a=sp("NJ", SSB[y] + 20000), b=sp("NJ", SSB[y] + 5000), deps=(11,))),
        ("NJ 300k one earner (Additional Medicare withheld)", dict(a=sp("NJ", 300000), deps=(7, 12))),
        # NJ-only middle income
        ("55k NJ, ptax 8k (NJ property deduction vs credit)", dict(a=sp("NJ", 55000), ptax=8000)),
        ("85k NJ + 70k NJ, kids 1/3, ptax 10k", dict(a=sp("NJ", 85000), b=sp("NJ", 70000), deps=(1, 3), ptax=10000, childcare=7000)),
        ("130k NJ, 401k 23k, health 5k", dict(a=sp("NJ", 130000, 23000, 5000))),
        # payroll HSA (spec: Wage definitions): lowers federal, NY and FICA wages, not NJ wages
        ("HSA: 90k NY, HSA 4k family, kid 3", dict(a=sp("NY", 90000, hsa=4000), deps=(3,), cov="family")),
        ("HSA: 90k NJ only, HSA 4k family", dict(a=sp("NJ", 90000, hsa=4000), cov="family")),
        ("HSA: 150k NY + 100k NJ, HSA 4k each, family", dict(a=sp("NY", 150000, hsa=4000), b=sp("NJ", 100000, hsa=4000), cov="family")),
        ("HSA: 300k NY, 401k 23k, HSA family limit", dict(a=sp("NY", 300000, 23000, hsa=fam), cov="family", ptax=14000, mort=9000)),
        ("HSA: NY at SS wage base, HSA family limit", dict(a=sp("NY", SSB[y], hsa=fam), cov="family")),
        ("HSA: 40k NJ, kids 2/6, HSA 2k (EIC)", dict(a=sp("NJ", 40000, hsa=2000), deps=(2, 6), cov="family")),
        ("HSA: 45k NY, kids 1/4, childcare 3k, HSA 3k", dict(a=sp("NY", 45000, hsa=3000), deps=(1, 4), childcare=3000, cov="family")),
        ("HSA: 120k NY age 55+, family limit + 1,000 catch-up", dict(a=sp("NY", 120000, hsa=fam + 1000, age55=True), cov="family")),
        ("HSA: 100k NY + 80k NJ, self-only limit each", dict(a=sp("NY", 100000, hsa=slf), b=sp("NJ", 80000, hsa=slf), cov="self")),
        ("HSA: 205k NY, HSA 8k (Medicare wages under 200k)", dict(a=sp("NY", 205000, hsa=8000), cov="family")),
        ("HSA: 110k NY + 90k NY, 401k, health, HSA, FSA, kids 2/4", dict(a=sp("NY", 110000, 15000, 3000, hsa=5000), b=sp("NY", 90000, 8000, 2000, hsa=3000),
                                                                      deps=(2, 4), childcare=9000, dcfsa=(5000, 1), cov="family")),
        ("HSA: 400k NY + 200k NJ, HSA 8k, investments, itemizer", dict(a=sp("NY", 400000, hsa=8000), b=sp("NJ", 200000), cov="family", interest=10000,
                                                                       ordDiv=20000, qualDiv=15000, lt=50000, ptax=20000, mort=25000, don=10000)),
        ("HSA: 60k NJ (HSA 5k) + 60k NY", dict(a=sp("NJ", 60000, hsa=5000), b=sp("NY", 60000), cov="family", deps=(8,))),
        ("HSA: 120k NJ only, HSA 7k, ptax 9k", dict(a=sp("NJ", 120000, hsa=7000), cov="family", ptax=9000)),
        ("HSA: 70k NY + 0, HSA 3k, kids 2/5/9, childcare 5k (CTC refundable)", dict(a=sp("NY", 70000, hsa=3000), deps=(2, 5, 9), childcare=5000, cov="family")),
    ]
    for desc, k in rows:
        a = k.pop("a"); b = k.pop("b", None)
        t.append(S(f"S{n}", desc, a, b, **k)); n += 1
    return t


if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    for y in (2025, 2026):
        rows = matrix(y)
        for r in rows: r["input"]["year"] = y
        json.dump(rows, open(os.path.join(here, "out", f"scenarios_{y}.json"), "w"), indent=1)
        print(y, len(rows), "scenarios")
