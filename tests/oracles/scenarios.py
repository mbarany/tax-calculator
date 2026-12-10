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


# ---------------------------------------------------------------------------------------------------------------
# Filing statuses (docs/spec.md sections 2, 6, 8, 9; decisions 2026-12-10): SG = single, HH = head of household, MS = married filing
# separately. Joint households above are unchanged. Status constants below only place a household on a boundary
# (draft section 14 / research 14 Table 3, 4, 10; research 15; research 16); the tools compute everything themselves.
STD_ST = {"single": {2025: 15750, 2026: 16100}, "hoh": {2025: 23625, 2026: 24150}, "separate": {2025: 15750, 2026: 16100}}
QD0_ST = {"single": {2025: 48350, 2026: 49450}, "hoh": {2025: 64750, 2026: 66200}, "separate": {2025: 48350, 2026: 49450}}
QD15_ST = {"single": {2025: 533400, 2026: 545500}, "hoh": {2025: 566700, 2026: 579600}, "separate": {2025: 300000, 2026: 306850}}
NY_STD = {"single": 8000, "hoh": 11200, "separate": 8000}
HFSA = {2025: 3300, 2026: 3400}             # health FSA plan-year limit (spec section 14)
EIC_END = {2025: [19104, 50434, 57310, 61555], 2026: [19540, 51593, 58629, 62974]}   # non-joint phase-out ends (draft 14.1)


def sp2(state="none", salary=0, k401=0, health=0, hsa=0, fsa=0, age55=False):
    r = sp(state, salary, k401, health, hsa, age55)
    if fsa: r["healthFsa"] = fsa
    return r


def dep(age, student=False, by=None):
    d = {"age": age, "student": student}
    if by is not None: d["claimedBy"] = by
    return d


def T(sid, desc, status, a, b=None, deps=(), childcare=0, dcfsa=(0, 0), interest=0, ordDiv=0, qualDiv=0, st=0, lt=0,
      don=0, ptax=0, mort=0, cov=None, alloc=None):
    """One status household. deps: ints (age), "19s" strings (student) or dicts from dep()."""
    ds = []
    for d in deps:
        if isinstance(d, dict): ds.append(d)
        elif isinstance(d, str): ds.append({"age": int(d[:-1]), "student": True})
        else: ds.append({"age": d, "student": False})
    inp = {"filingStatus": status, "spouses": [a, b or sp()], "dcfsa": {"amount": dcfsa[0], "spouse": dcfsa[1]},
           "dependents": ds, "childcare": childcare, "interest": interest, "ordDividends": ordDiv, "qualDividends": qualDiv,
           "stGains": st, "ltGains": lt, "donations": don, "propertyTax": ptax, "mortgageInterest": mort}
    if cov: inp["hsaCoverage"] = cov
    if alloc is not None: inp["allocation"] = alloc
    return dict(id=sid, desc=desc, input=inp)


WAGES = [9000, 11500, 14000, 18000, 23000, 28000, 34000, 41000, 50000, 62000, 75000, 90000, 110000, 135000, 165000,
         200000, 240000, 300000, 380000, 500000, 650000, 850000, 1100000, 1600000, 3000000, 6500000]


def one_person(y, status):
    """About 150 single or head of household households (spouses[1] is left empty; the status ignores it)."""
    P = "SG" if status == "single" else "HH"
    std, q0, q15, nystd = STD_ST[status][y], QD0_ST[status][y], QD15_ST[status][y], NY_STD[status]
    hh = status == "hoh"
    t = []
    add = lambda desc, a, **k: t.append(T(f"{P}{len(t) + 1:03d}", desc, status, a, **k))
    kidsets = [(4,), (2, 9), (7,), (1, 5, 11), (14,), (3, 8, 15, 16)] if hh else [(), (), (), (), (), ()]
    # 1. income ladder, NY and NJ jobs (hoh: children cycle through age groups)
    for i, w in enumerate(WAGES):
        for j, ws in enumerate(("NY", "NJ")):
            ks = kidsets[(i + j) % len(kidsets)]
            add(f"{w // 1000}k {ws}" + (f", kids {'/'.join(map(str, ks))}" if ks else ""), sp2(ws, w), deps=ks)
    # 2. children by age group (single: dependents who are not qualifying children for HoH-type rules are still allowed)
    groups = [((0,), "under 1"), ((3,), "age 3"), ((5,), "age 5 (NJ CTC top age)"), ((6,), "age 6"), ((12,), "age 12 (care age top)"),
              ((13,), "age 13"), ((16,), "age 16 (CTC top age)"), ((17,), "age 17 (other dependent)"), ((18,), "age 18"),
              (("18s",), "18 student"), (("21s",), "21 student"), (("23s",), "23 student (EIC child)"), ((22,), "22 non-student"),
              ((1, 4, 7, 10), "four kids under 11"), ((2, 6, 13, "19s"), "mixed ages")]
    incomes = [16000, 27000, 38000, 52000, 70000, 130000, 260000]
    for gi, (ages, label) in enumerate(groups):
        for k in range(2):
            w = incomes[(gi + 3 * k) % len(incomes)]
            ws = "NJ" if (gi + k) % 2 == 0 else "NY"
            care = 3000 if any(isinstance(a, int) and a < 13 for a in ages) and k == 0 else 0
            add(f"{w // 1000}k {ws}, dependent(s) {label}" + (", childcare 3k" if care else ""), sp2(ws, w), deps=ages, childcare=care)
    # 3. EIC (non-joint phase-out ends +/- 1 and the plateau)
    ends = EIC_END[y]
    for n, ks in enumerate([(), (6,), (6, 9), (3, 6, 9)]):
        if not hh and n > 0: continue
        if hh and n == 0: ks = (17,)          # hoh with only an other-dependent: EIC 0 children column
        nk = n if (hh and n > 0) else 0
        for dlt, ws in ((-1, "NJ"), (0, "NY"), (1, "NJ")):
            add(f"EIC {nk} children, earned income at phase-out end {dlt:+d}", sp2(ws, ends[nk] + dlt), deps=ks)
        add(f"EIC {nk} children, plateau 12k", sp2("NJ", 12000), deps=ks)
    # 4. federal table / NJ / NY boundaries
    add("federal taxable 99,999 (table)", sp2("NJ", 99999 + std), deps=kidsets[0])
    add("federal taxable 100,000 (worksheet)", sp2("NJ", 100000 + std), deps=kidsets[0])
    add("NJ taxable 74,100 (NJ 70-80k table rows)", sp2("NJ", 74100 + 1000 + (1500 if hh else 0)), deps=kidsets[2])
    nj_thr = 20000 if hh else 10000
    add(f"NJ gross income at the no-tax threshold {nj_thr:,}", sp2("NJ", nj_thr), deps=kidsets[2])
    add(f"NJ gross income at the no-tax threshold + 1", sp2("NJ", nj_thr + 1), deps=kidsets[2])
    add("NY taxable 64,999", sp2("NY", 64999 + nystd + 1000 * len(kidsets[1])), deps=kidsets[1])
    add("NY taxable 65,000", sp2("NY", 65000 + nystd + 1000 * len(kidsets[1])), deps=kidsets[1])
    add("NY AGI 107,650", sp2("NY", 107650)); add("NY AGI 107,651", sp2("NY", 107651))
    add("NY AGI 157,650 (first worksheet flat)", sp2("NY", 157650))
    top1 = 269300 if hh else 215400
    add(f"NY taxable {top1:,} (first worksheet top)", sp2("NY", top1 + nystd))
    add(f"NY taxable {top1 + 1:,} (recapture worksheet)", sp2("NY", top1 + 1 + nystd))
    for agi in (5000, 6000, 7000, 20000, 22000, 25000, 28000, 28001, 32000):   # household credit row edges
        add(f"NY household credit row edge, AGI {agi:,}", sp2("NY", agi), deps=kidsets[1][:1] if hh else ())
    add("at the Social Security wage base + 1", sp2("NY", SSB[y] + 1))
    add("Medicare wages 200,000 (Additional Medicare threshold)", sp2("NJ", 200000))
    add("Medicare wages 200,001", sp2("NJ", 200001))
    # 5. investments, capital gain rate edges, NIIT
    for dlt in (-1, 0, 1):
        add(f"LT 20k, taxable at top of 0% rate {dlt:+d}", sp2("NJ", q0 + dlt + std - 20000), lt=20000)
        add(f"LT 100k, taxable at top of 15% rate {dlt:+d}", sp2("NY", q15 + dlt + std - 100000), lt=100000)
    add("qualified dividends 15k straddling the 0% top", sp2("NY", q0 + 5000 + std - 15000), ordDiv=15000, qualDiv=15000)
    add("investment income only (no job), 60k", sp2("none", 0), interest=8000, ordDiv=12000, qualDiv=10000, lt=40000)
    add("190k NJ + interest 20k (NIIT straddle)", sp2("NJ", 190000), interest=20000)
    add("300k NY, investments (NIIT)", sp2("NY", 300000), interest=5000, ordDiv=15000, qualDiv=12000, st=5000, lt=40000)
    add("90k NJ, ST 10k, interest 1.5k", sp2("NJ", 90000), st=10000, interest=1500, deps=kidsets[3])
    add("60k NY, interest 12k (EIC investment limit)", sp2("NY", 25000), interest=12000, deps=kidsets[1])
    add("1M NY, LT 500k, donation 150k, ptax 30k", sp2("NY", 1000000), ordDiv=60000, qualDiv=50000, lt=500000, don=150000, ptax=30000)
    add("200k NJ, LT 800k (AMT probe)", sp2("NJ", 200000), lt=800000, ptax=15000, mort=10000)
    # 6. itemizers, SALT cap / phase-down, 2026 limitation, AMT
    add("150k NJ, ptax 12k, mortgage 18k, donation 4k", sp2("NJ", 150000), ptax=12000, mort=18000, don=4000, deps=kidsets[4])
    add("95k NY, ptax 9k, mortgage 11k (itemize vs standard)", sp2("NY", 95000), ptax=9000, mort=11000, don=1500)
    add("520k NY, ptax 18k, donation 10k (SALT phase-down)", sp2("NY", 520000), ptax=18000, don=10000)
    add("600k NJ, ptax 25k, mortgage 20k (SALT floor)", sp2("NJ", 600000), ptax=25000, mort=20000, don=8000)
    add("700k NY, ptax 20k, mortgage 30k, donation 40k (2026 limitation)", sp2("NY", 700000), ptax=20000, mort=30000, don=40000)
    add("400k NJ, ptax 35k, mortgage 25k (AMT probe)", sp2("NJ", 400000), ptax=35000, mort=25000, deps=kidsets[5])
    add("2M NY, donation 400k, ptax 40k (2026 floor)", sp2("NY", 2000000), interest=50000, don=400000, ptax=40000, mort=25000)
    add("60k NY, donation 500 (2026 non-itemizer)", sp2("NY", 60000), don=500, deps=kidsets[0])
    add("75k NJ, donation 1,500 (2026 non-itemizer cap)", sp2("NJ", 75000), don=1500)
    add("55k NJ, ptax 8k (NJ property deduction vs credit)", sp2("NJ", 55000), ptax=8000, deps=kidsets[1])
    add("NJ gross 10k-20k, ptax 4k (property eligibility)", sp2("NJ", 15000), ptax=4000)
    # 7. payroll deductions
    hsa_cov = "family" if hh else "self"
    lim = (HSA_FAM if hh else HSA_SELF)[y]
    add("120k NY, 401k 23k, health 4k", sp2("NY", 120000, 23000, 4000), deps=kidsets[3])
    add("80k NJ, 401k 10k, health 3k, health FSA 2.5k", sp2("NJ", 80000, 10000, 3000, fsa=2500))
    add("70k NY, health FSA at the limit", sp2("NY", 70000, fsa=HFSA[y]), deps=kidsets[2])
    add(f"90k NY, HSA {hsa_cov} limit", sp2("NY", 90000, hsa=lim), cov=hsa_cov, deps=kidsets[0])
    add(f"90k NJ, HSA {hsa_cov} limit", sp2("NJ", 90000, hsa=lim), cov=hsa_cov)
    add("130k NY age 55+, HSA limit + catch-up", sp2("NY", 130000, hsa=lim + 1000, age55=True), cov=hsa_cov)
    add("40k NJ, HSA 2k (EIC)", sp2("NJ", 40000, hsa=2000), cov=hsa_cov, deps=kidsets[1])
    add("205k NY, HSA 4k (Medicare wages under 200k)", sp2("NY", 205000, hsa=4000), cov=hsa_cov)
    add("SS wage base, 401k, health, HSA", sp2("NY", SSB[y], 20000, 3000, hsa=3000), cov=hsa_cov)
    ck = kidsets[3] if hh else (4,)
    add("60k NJ, kid(s), childcare 6k, dependent care FSA 3k", sp2("NJ", 60000), deps=ck, childcare=6000, dcfsa=(3000, 0))
    add("110k NY, kid(s), childcare 12k, dependent care FSA at limit", sp2("NY", 110000), deps=ck, childcare=12000, dcfsa=(DCFSA[y], 0))
    add("45k NY, kid(s), childcare 2k, dependent care FSA 4k (forfeit)", sp2("NY", 45000), deps=ck, childcare=2000, dcfsa=(4000, 0))
    add("3.5k NJ, kid(s), childcare 5k, FSA 3k (earned-income limit)", sp2("NJ", 3500), deps=ck, childcare=5000, dcfsa=(3000, 0))
    add("150k NJ, kid(s), childcare 9k, no FSA (2026 care credit column)", sp2("NJ", 150000), deps=ck, childcare=9000)
    add("76k NY, kid(s), childcare 4k (2026 second step)", sp2("NY", 76000), deps=ck, childcare=4000)
    add("103k NJ, kid(s), childcare 4k", sp2("NJ", 103000), deps=ck, childcare=4000)
    # 8. NJ child tax credit tiers (taxable income edges) and NJ property tax with children
    if hh:
        for ti in (30000, 30001, 40000, 50000, 60000, 80000, 80001):
            add(f"NJ CTC, NJ taxable {ti:,}, kids 2/4", sp2("NJ", ti + 1000 + 3000), deps=(2, 4))
        add("hoh with no dependents (warning case)", sp2("NJ", 65000))
        add("hoh with no dependents, NY 150k", sp2("NY", 150000))
    return t


def separate(y):
    """About 150 married-filing-separately households: each spouse's own return (draft sections 2, 3, 6, 8, 9)."""
    t = []
    add = lambda desc, a, b, **k: t.append(T(f"MS{len(t) + 1:03d}", desc, "separate", a, b, **k))
    std = STD_ST["separate"][y]
    al = lambda inv=None, pt=None, mo=None, do=None, cc=None: {k: v for k, v in (("investmentShareA", inv), ("propertyTaxShareA", pt),
                                                                             ("mortgageShareA", mo), ("donationShareA", do),
                                                                             ("childcareSpouse", cc)) if v is not None}
    pairs = [("NY", "NY"), ("NY", "NJ"), ("NJ", "NJ"), ("NJ", "NY"), ("NY", "none"), ("none", "NJ")]
    ladder = [(18000, 9000), (30000, 22000), (45000, 45000), (60000, 25000), (85000, 70000), (120000, 40000), (150000, 150000),
              (200000, 90000), (260000, 0), (350000, 180000), (500000, 300000), (900000, 100000), (1500000, 600000), (4000000, 250000)]
    # 1. ladder over work-state pairs, defaults everywhere (allocation 0.5, default claimant)
    for i, (wa, wb) in enumerate(ladder):
        for j in range(2):
            a_ws, b_ws = pairs[(i + 2 * j) % len(pairs)]
            ks = [(), (5,), (3, 9), (12, 15)][(i + j) % 4]
            add(f"{wa // 1000}k {a_ws} / {wb // 1000}k {b_ws}" + (f", kids {'/'.join(map(str, ks))} (default claimant)" if ks else ""),
                sp2(a_ws, wa if a_ws != "none" else 0), sp2(b_ws, wb if b_ws != "none" else 0), deps=ks)
    # 2. allocation shares at defaults and extremes (0, 0.5, 1 and in between) with investments and itemized items
    for k, s in enumerate((0, 0.5, 1, 0.25, 0.8, 1, 0)):
        wa, wb = [(90000, 60000), (160000, 140000), (250000, 30000), (70000, 70000), (400000, 120000), (40000, 200000), (300000, 300000)][k]
        a_ws, b_ws = pairs[k % len(pairs)]
        if a_ws == "none": a_ws = "NY"
        if b_ws == "none": b_ws = "NJ"
        add(f"shares all {s}: investments, ptax, mortgage, donations", sp2(a_ws, wa), sp2(b_ws, wb),
            interest=6000, ordDiv=9000, qualDiv=7000, st=3000, lt=25000, ptax=14000, mort=16000, don=6000,
            alloc=al(s, s, s, s))
        add(f"investments share {s}, other shares {1 - s}", sp2(b_ws, wb), sp2(a_ws, wa),
            interest=12000, ordDiv=20000, qualDiv=18000, lt=60000, ptax=10000, mort=24000, don=3000,
            alloc=al(s, 1 - s, 1 - s, 1 - s))
    # 3. dependents claimed both ways, explicit and default, and the childcare return
    add("kids 2/6 both claimed by spouse 1 (explicit), childcare 7k", sp2("NY", 80000), sp2("NJ", 60000),
        deps=(dep(2, by=0), dep(6, by=0)), childcare=7000)
    add("kids 2/6 both claimed by spouse 2 (explicit), childcare 7k", sp2("NY", 80000), sp2("NJ", 60000),
        deps=(dep(2, by=1), dep(6, by=1)), childcare=7000)
    add("kids split 4 (spouse 1) / 10 (spouse 2), childcare on spouse 2", sp2("NJ", 95000), sp2("NJ", 95000),
        deps=(dep(4, by=0), dep(10, by=1)), childcare=5000, alloc=al(cc=1))
    add("kids split, equal preliminary AGI (default claimant tie -> spouse 1)", sp2("NY", 70000), sp2("NY", 70000), deps=(3, 8))
    add("default claimant: spouse 2 higher AGI", sp2("NJ", 40000), sp2("NY", 120000), deps=(1, 7, 14), childcare=6000)
    add("default claimant by investment income (spouse 1 share 1)", sp2("NJ", 60000), sp2("NJ", 75000), deps=(5,),
        interest=10000, ordDiv=10000, qualDiv=8000, lt=10000, alloc=al(inv=1))
    add("student dependents 19s/21s claimed by spouse 2", sp2("NY", 150000), sp2("NJ", 50000), deps=(dep(19, True, 1), dep(21, True, 1)))
    add("dependent 17 (other dependent) claimed by spouse 1", sp2("NJ", 90000), sp2("NY", 90000), deps=(dep(17, by=0),))
    add("four kids split 2/2", sp2("NY", 110000), sp2("NJ", 85000), deps=(dep(1, by=0), dep(4, by=1), dep(8, by=0), dep(13, by=1)), childcare=9000)
    add("young kids, low incomes (no EIC, no care credit for separate)", sp2("NJ", 22000), sp2("NJ", 14000), deps=(1, 3), childcare=4000)
    # 4. dependent care FSA on the separate return (line 19 other spouse, line 21 half limit, line 16 on another return)
    half = {2025: 2500, 2026: 3750}[y]
    add("FSA spouse 1 at half limit, claims the child", sp2("NY", 90000), sp2("NJ", 70000), deps=(dep(4, by=0),), childcare=6000, dcfsa=(half, 0))
    add("FSA spouse 1 above half limit (taxable excess)", sp2("NY", 90000), sp2("NJ", 70000), deps=(dep(4, by=0),), childcare=8000, dcfsa=(DCFSA[y], 0))
    add("FSA spouse 2, child claimed by spouse 1 (FSA taxable on spouse 2)", sp2("NY", 90000), sp2("NJ", 70000), deps=(dep(4, by=0),),
        childcare=6000, dcfsa=(3000, 1), alloc=al(cc=0))
    add("FSA spouse 1, other spouse earns 1,500 (line 19 limit)", sp2("NJ", 80000), sp2("NJ", 1500), deps=(dep(6, by=0),), childcare=6000, dcfsa=(half, 0))
    add("FSA spouse 1, other spouse no job (line 19 = 0)", sp2("NY", 80000), sp2("none", 0), deps=(dep(6, by=0),), childcare=6000, dcfsa=(2000, 0))
    add("FSA spouse 2, childcare return = spouse 2 by default", sp2("NJ", 50000), sp2("NY", 100000), deps=(dep(2, by=1), dep(9, by=1)),
        childcare=10000, dcfsa=(half, 1))
    add("FSA with no child under 13 (forfeited)", sp2("NY", 130000), sp2("NJ", 60000), deps=(dep(15, by=0),), dcfsa=(3000, 0))
    add("FSA above childcare (partly forfeited)", sp2("NY", 75000), sp2("NY", 65000), deps=(dep(3, by=0),), childcare=1500, dcfsa=(2500, 0))
    # 5. thresholds: SALT 250,000 / floor, Additional Medicare and NIIT 125,000, AMT add-back zero point
    salt_t = {2025: 250000, 2026: 252500}[y]
    for dlt in (-1, 0, 1):
        add(f"spouse 1 MAGI at separate SALT threshold {dlt:+d}, itemizer", sp2("NJ", salt_t + dlt), sp2("NJ", 50000), ptax=16000, mort=30000, don=4000)
    add("spouse 1 SALT at floor (AGI 360k)", sp2("NY", 360000), sp2("NJ", 40000), ptax=20000, mort=30000, don=5000)
    for w in (125000, 125001, 140000):
        add(f"Medicare wages {w:,} on spouse 1 (Additional Medicare 125,000)", sp2("NJ", w), sp2("NY", 60000))
    add("NIIT 125,000: spouse 1 120k wages + investments", sp2("NY", 120000), sp2("NJ", 30000), interest=10000, ordDiv=10000, qualDiv=6000, alloc=al(inv=1))
    add("AMT add-back zero point: spouse 1 1.2M, LT 300k", sp2("NY", 1200000), sp2("NJ", 50000), lt=300000, ptax=30000, mort=20000, alloc=al(inv=1, pt=1, mo=1))
    add("AMT probe: spouse 1 700k NJ, ptax 40k", sp2("NJ", 700000), sp2("NY", 80000), ptax=40000, mort=30000, alloc=al(pt=1, mo=1))
    add("capital gain 15% top for separate +/- around 300k", sp2("NJ", QD15_ST["separate"][y] + std - 100000), sp2("NY", 40000), lt=100000, alloc=al(inv=1))
    add("0% top for separate", sp2("NY", QD0_ST["separate"][y] + std - 20000), sp2("NJ", 30000), lt=20000, alloc=al(inv=1))
    add("both over the separate 37% start", sp2("NY", 500000), sp2("NY", 450000))
    add("2026 itemized limitation: spouse 1 450k itemizer", sp2("NY", 450000), sp2("NJ", 90000), ptax=20000, mort=40000, don=30000, alloc=al(pt=1, mo=1, do=1))
    # 6. pair rules (federal: both itemize or both standard; New York: same when both have a NY return)
    add("pair: spouse 1 big itemizer, spouse 2 small (forces both itemize?)", sp2("NJ", 200000), sp2("NJ", 30000), ptax=24000, mort=40000, don=10000,
        alloc=al(pt=1, mo=1, do=1))
    add("pair: spouse 1 small itemizer, spouse 2 none", sp2("NY", 90000), sp2("NY", 85000), ptax=8000, mort=9000, alloc=al(pt=1, mo=1))
    add("pair NY: both NY, mortgage on spouse 2", sp2("NY", 140000), sp2("NY", 110000), ptax=12000, mort=28000, don=3000, alloc=al(pt=0.5, mo=0, do=0))
    add("pair NY: both NY, high spouse 1 itemizer", sp2("NY", 420000), sp2("NY", 60000), ptax=22000, mort=35000, don=20000, alloc=al(pt=1, mo=1, do=1))
    add("pair: NY spouse itemizes, NJ spouse does not", sp2("NY", 180000), sp2("NJ", 45000), ptax=15000, mort=20000, alloc=al(pt=0.8, mo=1))
    add("2026 non-itemizer gifts, both standard", sp2("NJ", 70000), sp2("NY", 50000), don=1800, alloc=al(do=0.25))
    # 7. New York household credit table 3 (combined federal AGI), one and two NY returns
    for ca, cb in ((3000, 1500), (4000, 2000), (12000, 7999), (12000, 8000), (15000, 7000), (14000, 11000), (16000, 12000),
                   (20000, 12000), (20000, 12001)):
        add(f"NY household credit table 3, combined AGI {ca + cb:,}", sp2("NY", ca), sp2("NJ" if ca % 2 else "NY", cb), deps=(dep(4, by=0),))
    # 8. New Jersey: property tax halving, 7,500 cap, 25 credit, 10,000 threshold
    add("NJ property tax 20k halves to 10k each (cap 7,500)", sp2("NJ", 120000), sp2("NJ", 80000), ptax=20000)
    add("NJ property tax 1.6k: credit 25 vs deduction", sp2("NJ", 30000), sp2("NJ", 25000), ptax=1600)
    add("NJ gross 10,000 on spouse 2 (no-tax threshold)", sp2("NJ", 50000), sp2("NJ", 10000))
    add("NJ gross 10,001 on spouse 2", sp2("NJ", 50000), sp2("NJ", 10001))
    add("NJ table 70-80k on spouse 1 (no correction for separate)", sp2("NJ", 76100), sp2("NJ", 40000))
    add("NJ low income with property tax", sp2("NJ", 15000), sp2("NJ", 12000), ptax=6000)
    # 9. payroll deductions on each spouse
    add("401k, health, health FSA on both", sp2("NY", 150000, 23000, 4000, fsa=2500), sp2("NJ", 100000, 15000, 3000, fsa=1500))
    add("HSA family split (each spouse own HSA)", sp2("NY", 120000, hsa=4000), sp2("NJ", 90000, hsa=4000), cov="family")
    add("HSA self-only each, age 55 spouse 2", sp2("NY", 100000, hsa=HSA_SELF[y]), sp2("NY", 80000, hsa=HSA_SELF[y] + 1000, age55=True), cov="self")
    add("SS wage base on both", sp2("NJ", SSB[y] + 10000), sp2("NY", SSB[y] + 5000))
    add("401k at 23.5k on low earner (wages 30k)", sp2("NJ", 30000, 23500), sp2("NY", 90000))
    # 10. NY-specific for separate: one NY return vs two, NY worksheets, NY table edges
    add("NY taxable 64,999 on spouse 1, spouse 2 NJ", sp2("NY", 64999 + 8000), sp2("NJ", 50000))
    add("NY taxable 65,000 on spouse 1, spouse 2 NY", sp2("NY", 65000 + 8000), sp2("NY", 50000))
    add("NY AGI 107,651 spouse 1, worksheet", sp2("NY", 107651), sp2("NY", 20000))
    add("NY taxable 215,401 spouse 1 (recapture)", sp2("NY", 215401 + 8000), sp2("NJ", 60000))
    add("NY AGI over 1,077,550 spouse 1", sp2("NY", 1300000), sp2("NY", 100000))
    add("NY spouse with investments allocated away", sp2("NY", 100000), sp2("NJ", 0), interest=20000, ordDiv=30000, qualDiv=25000, lt=50000, alloc=al(inv=0))
    # 11. random fill (deterministic) to reach about 150: mixed everything
    import random
    rnd = random.Random(1000 + y)
    while len(t) < 150:
        wa = rnd.choice([0, 15000, 35000, 55000, 80000, 110000, 160000, 230000, 340000, 600000])
        wb = rnd.choice([0, 12000, 28000, 48000, 75000, 105000, 150000, 210000, 400000])
        a_ws = rnd.choice(["NY", "NJ"]) if wa else "none"; b_ws = rnd.choice(["NY", "NJ"]) if wb else "none"
        if a_ws == b_ws == "none": a_ws, wa = "NY", 65000
        nk = rnd.choice([0, 0, 1, 2, 3]); ks = tuple(dep(rnd.randint(0, 20), by=rnd.choice([0, 1, None])) for _ in range(nk))
        inv = rnd.choice([0, 0, 1]); inc = dict(interest=rnd.choice([0, 800, 5000]), ordDiv=0, qualDiv=0, lt=0, st=0)
        if inv: inc.update(ordDiv=8000, qualDiv=6000, lt=rnd.choice([0, 15000, 80000]), st=rnd.choice([0, 4000]))
        it = rnd.choice([0, 1])
        items = dict(ptax=rnd.choice([0, 6000, 13000]), mort=rnd.choice([0, 9000, 22000]), don=rnd.choice([0, 800, 2500])) if it else {}
        care = 5000 if any(d["age"] < 13 for d in ks) and rnd.random() < 0.5 else 0
        shares = al(*[round(rnd.choice([0, 0.25, 0.5, 0.75, 1]), 2) for _ in range(4)])
        invt = inc["interest"] + inc["ordDiv"] + inc["st"] + inc["lt"]
        ok = all(items.get("don", 0) * (s_d if i == 0 else 1 - s_d) <= 0.6 * (w + invt * (s_i if i == 0 else 1 - s_i))
                 for s_i, s_d in [(shares["investmentShareA"], shares["donationShareA"])] for i, w in enumerate((wa, wb)))
        if not ok: continue
        add(f"mixed {wa // 1000}k {a_ws} / {wb // 1000}k {b_ws}, {nk} dependents", sp2(a_ws, wa), sp2(b_ws, wb),
            deps=ks, childcare=care, alloc=shares, **inc, **items)
    return t


# ---------------------------------------------------------------------------------------------------------------
# Homes (docs/spec-new-york-residents-draft.md sections 1, 2, 8 to 14): New York State outside the two cities ("NY",
# ids NYS-*), New York City ("NYC", NYC-*), Yonkers ("Yonkers", YK-*), every filing status, about 120 households per
# home, status and year; plus New Jersey homes with a Yonkers job (NJY-*). Constants below only place a household on a
# boundary (draft section 14); the tools compute everything themselves.
HOME_PREFIX = {"NY": "NYS", "NYC": "NYC", "Yonkers": "YK"}
ST_LETTER = {"joint": "J", "single": "S", "hoh": "H", "separate": "M"}
NY_STD_ALL = {"joint": 16050, "single": 8000, "hoh": 11200, "separate": 8000}          # IT-201 line 34 standard
ESCC_TH = {"joint": 110000, "single": 75000, "hoh": 75000, "separate": 55000}          # draft 14.1
ELIM_TH = {2025: {"joint": [36789, 46350, 54545], "other": [31503, 36824, 46512]},      # draft 14.5, 1 to 3 dependents
           2026: {"joint": [37765, 47580, 55992], "other": [32339, 37801, 47746]}}
NYC_HH_EDGES = {"single": (10000, 12500), "separate": (15000, 17500, 20000, 22500), "joint": (15000, 17500, 20000, 22500),
                "hoh": (15000, 17500, 20000, 22500)}
NYS_HH_EDGES = (5000, 7000, 20000, 22000, 25000, 28000, 32000)
EIC_RAMP = (4999, 5000, 7500, 14999, 15000, 17500, 19999, 20000, 22500, 39999, 40000, 42499, 42500)


def ysp(state="none", salary=0, k401=0, health=0, hsa=0, fsa=0, age55=False, yk=False):
    r = sp2(state, salary, k401, health, hsa, fsa, age55)
    if yk: r["workInYonkers"] = True
    return r


def home_set(y, home, status):
    """About 120 households for one home and filing status. Spouse 1 carries every pin; spouse 2 is empty for joint pins
    (household amounts) and a fixed 30k New York earner for separate pins (spouse 1's own return is pinned)."""
    P = f"{HOME_PREFIX[home]}-{ST_LETTER[status]}"
    t = []
    one = status in ("single", "hoh")
    nystd = NY_STD_ALL[status]
    def add(desc, a, b=None, deps=(), **k):
        ds = list(deps)
        if status == "hoh" and not ds: ds = [17]                      # head of household needs a dependent
        if status == "separate":
            ds = [d if isinstance(d, dict) else dep(int(d[:-1]), True, 0) if isinstance(d, str) else dep(d, by=0) for d in ds]
            if b is None: b = ysp("NY", 30000)
            k.setdefault("alloc", {"investmentShareA": 1, "propertyTaxShareA": 1, "mortgageShareA": 1, "donationShareA": 1})
        r = T(f"{P}{len(t) + 1:03d}", desc, status, a, None if one else b, deps=ds, **k)
        r["input"]["home"] = home
        t.append(r)
    # 1. income ladder over work states and children by age group (under 4 included)
    wages = [9000, 14000, 19000, 24000, 31000, 38000, 47000, 58000, 72000, 90000, 115000, 150000, 200000, 280000, 420000,
             650000, 1100000, 2500000]
    kidsets = [(), (2,), (0, 5), (3, 4), (1, 7, 12), (4, 9, 15), (16,), (17,), (2, 6, 13, "19s")]
    pairs = [("NY", "NY"), ("NY", "NJ"), ("NJ", "NY"), ("NY", "none"), ("NJ", "NJ"), ("none", "NY")]
    for i, w in enumerate(wages):
        ks = kidsets[i % len(kidsets)] if (status != "single" or i % 2) else ()
        if one:
            ws = ("NY", "NJ", "NY")[i % 3]
            add(f"{w // 1000}k {ws}" + (f", kids {'/'.join(map(str, ks))}" if ks else ""), ysp(ws, w, yk=(i % 5 == 4 and ws == "NY")), deps=ks)
        else:
            a_ws, b_ws = pairs[i % len(pairs)]
            wb = int(w * 0.6)
            add(f"{w // 1000}k {a_ws} / {wb // 1000}k {b_ws}" + (f", kids {'/'.join(map(str, ks))}" if ks else ""),
                ysp(a_ws, w if a_ws != "none" else 0, yk=(i % 5 == 4 and a_ws == "NY")),
                ysp(b_ws, wb if b_ws != "none" else 0, yk=(i % 7 == 3 and b_ws == "NY")), deps=ks)
    # 2. children by age group, two incomes each (Empire State child credit 1,000 under 4 / older amount 4 to 16; care ages)
    groups = [(0,), (2,), (3,), (4,), (5,), (12,), (13,), (16,), (17,), ("18s",), (3, 4, 16), (0, 2, 3, 10)]
    for gi, ages in enumerate(groups):
        w = (42000, 95000)[gi % 2]
        care = 4000 if any(isinstance(a, int) and a < 13 for a in ages) else 0
        add(f"{w // 1000}k NY, dependents {'/'.join(map(str, ages))}" + (", childcare 4k" if care else ""), ysp("NY", w), deps=ages, childcare=care)
    # 3. New York City earned income credit rate edges (IT-201 line 33), with children for a federal EIC
    for agi in EIC_RAMP:
        add(f"NYC EIC rate edge, AGI {agi:,}, kids 2/6", ysp("NY", agi), deps=(2, 6), childcare=1500 if agi in (14999, 20000) else 0)
    # 4. New York City care credit (2025 IT-216 Worksheet 2; 2026 the same steps), child under 4
    for agi in (25000, 25001, 25200, 27000, 30000, 30001):
        add(f"NYC care table edge, AGI {agi:,}, kids 1/6, childcare 4k", ysp("NY", agi), deps=(1, 6), childcare=4000)
    # 5. New York City income tax elimination credit (thresholds by dependents, width 5,000, investment limit 10,000)
    th = ELIM_TH[y]["joint" if status == "joint" else "other"]
    for n, dlt in ((1, -1), (1, 1), (1, 2500), (1, 5000), (1, 5001), (2, 1000), (2, 4000), (3, 2000)):
        ks = (3, 7, 11)[:n]
        add(f"elimination credit, {n} dependents, AGI threshold {dlt:+,}", ysp("NY", th[n - 1] + dlt), deps=ks)
    for inv in (10000, 10001):
        add(f"elimination credit, investment income {inv:,}", ysp("NY", th[1] + 1000 - inv), deps=(3, 7), interest=inv)
    # 6. Empire State child credit phase-out (floor to 1,000, 1.65%)
    for dlt in (-1, 0, 1, 999, 1000, 30000):
        add(f"Empire State child credit threshold {dlt:+,}, kids 2/5/10", ysp("NY", ESCC_TH[status] + dlt), deps=(2, 5, 10))
    # 7. 2026 New York care credit (606(c-2)) percentage and reduction edges (2025: IT-216)
    for agi in (15000, 15001, 219000, 219001, 750000, 760000):
        add(f"606(c-2) edge, AGI {agi:,}, kids 2/8, childcare 9k", ysp("NY", agi), deps=(2, 8), childcare=9000)
    # 8. New York City school tax credits and the city table limit
    add("school credit fixed amount, AGI 250,000", ysp("NY", 250000)); add("school credit fixed amount, AGI 250,001", ysp("NY", 250001))
    add("school credit rate reduction, city taxable 500,000", ysp("NY", 500000 + nystd))
    add("school credit rate reduction, city taxable 500,001", ysp("NY", 500001 + nystd))
    add("city taxable 64,999 (table)", ysp("NY", 64999 + nystd)); add("city taxable 65,000 (schedule)", ysp("NY", 65000 + nystd))
    # 9. household credits (state tables 1 to 3, city tables 4 to 6) at row edges
    for agi in NYS_HH_EDGES: add(f"NY household credit edge, AGI {agi:,}", ysp("NY", agi), deps=(6,) if status != "single" else ())
    for agi in NYC_HH_EDGES[status]: add(f"NYC household credit edge, AGI {agi:,} + 1", ysp("NY", agi + 1), deps=(6,) if status != "single" else ())
    # 10. itemizers (IT-196, Schedule A with local tax on line 5a, 2026 limitation and floor)
    add("120k NY, ptax 14k, mortgage 16k, donation 3k", ysp("NY", 120000), ptax=14000, mort=16000, don=3000, deps=(4,))
    add("260k NY, ptax 22k, mortgage 30k, donation 12k", ysp("NY", 260000), ptax=22000, mort=30000, don=12000)
    add("540k NY, ptax 25k, mortgage 20k, donation 20k (SALT phase-down)", ysp("NY", 540000), ptax=25000, mort=20000, don=20000)
    add("1.3M NY, ptax 40k, donation 200k (IT-196 over 1M)", ysp("NY", 1300000), ptax=40000, don=200000, mort=25000)
    add("85k NY, ptax 9k, mortgage 12k (itemize vs standard)", ysp("NY", 85000), ptax=9000, mort=12000, don=1500, deps=(2,))
    add("60k NY, donation 800 (2026 non-itemizer)", ysp("NY", 60000), don=800)
    # 11. investments
    add("investments only, interest 8k, dividends 12k, LT 40k", ysp("none", 0), interest=8000, ordDiv=12000, qualDiv=10000, lt=40000, deps=(5,))
    add("180k NY, LT 60k, qualified dividends 10k", ysp("NY", 180000), ordDiv=12000, qualDiv=10000, lt=60000)
    add("320k NY, investments (NIIT)", ysp("NY", 320000), interest=6000, ordDiv=15000, qualDiv=12000, st=4000, lt=50000, deps=(8,))
    add("70k NY, ST gains 9k, interest 2k", ysp("NY", 70000), st=9000, interest=2000, deps=(1, 4))
    add("900k NY, LT 400k, ptax 30k (AMT probe)", ysp("NY", 900000), lt=400000, ordDiv=30000, qualDiv=25000, ptax=30000, mort=10000)
    # 12. payroll deductions
    cov = "family" if status in ("joint", "hoh", "separate") else "self"
    lim = (HSA_FAM if cov == "family" else HSA_SELF)[y]
    if status == "separate": lim = HSA_SELF[y]
    add("110k NY, 401k 20k, health 4k", ysp("NY", 110000, 20000, 4000), deps=(3,))
    add("75k NY, health FSA at limit", ysp("NY", 75000, fsa=HFSA[y]), deps=(6,))
    add("95k NY, HSA at limit", ysp("NY", 95000, hsa=lim), cov=cov)
    add("130k NY age 55+, HSA limit + catch-up", ysp("NY", 130000, hsa=lim + 1000, age55=True), cov=cov)
    add("65k NY, childcare 6k, dependent care FSA 3k, kid 2", ysp("NY", 65000), deps=(2,), childcare=6000, dcfsa=(3000, 0))
    add("120k NY, childcare 12k, dependent care FSA at limit, kids 1/5", ysp("NY", 120000, 10000, 2000), deps=(1, 5), childcare=12000,
        dcfsa=(DCFSA[y] if status != "separate" else {2025: 2500, 2026: 3750}[y], 0))
    # 13. Yonkers jobs: Y-203 exclusion edges, a large Yonkers wage, the cap at the resident surcharge
    for w in (10000, 10001, 20000, 20001, 30000, 30001, 85000):
        add(f"Yonkers job, wages {w:,}", ysp("NY", w, yk=True), deps=(4,) if w < 40000 else ())
    add("Yonkers job 28k, kids 1/3/6 (credits above state tax: cap)", ysp("NY", 28000, yk=True), deps=(1, 3, 6), childcare=3000)
    add("Yonkers job 160k, NJ job on spouse 2", ysp("NY", 160000, yk=True), ysp("NJ", 70000), deps=(9,))
    # 14. New Jersey jobs at a New York home (NJ-1040NR, IT-112-R; no outside tool)
    add("NJ job 80k, health 5k, HSA 3k (IT-112-R line 24)", ysp("NJ", 80000, 0, 5000, hsa=3000), cov="family" if not one else "self", deps=(7,))
    add("NJ job 30k, kids 2/4 (refundable credits)", ysp("NJ", 30000), deps=(2, 4), childcare=2500)
    add("NJ job 9,500 (NJ no-tax threshold)", ysp("NJ", 9500))
    add("NJ job 300k, investments", ysp("NJ", 300000), interest=5000, ordDiv=8000, qualDiv=6000, lt=20000)
    # 15. seeded random fill to 120
    import random
    rnd = random.Random(f"{y}-{home}-{status}")
    while len(t) < 120:
        w = rnd.choice([0, 12000, 22000, 33000, 45000, 60000, 80000, 105000, 140000, 190000, 260000, 380000, 600000])
        ws = rnd.choice(["NY", "NY", "NY", "NJ"]) if w else "none"
        if ws == "none" and one: ws, w = "NY", 52000
        yk = ws == "NY" and rnd.random() < 0.25
        nk = rnd.choice([0, 1, 1, 2, 3]) if status != "hoh" else rnd.choice([1, 2, 3])
        ks = tuple(rnd.choice([0, 1, 2, 3, 4, 5, 7, 10, 12, 14, 16, 17]) for _ in range(nk))
        care = rnd.choice([0, 2000, 5000, 9000]) if any(a < 13 for a in ks) else 0
        inv = rnd.choice([0, 0, 0, 1])
        inc = dict(interest=rnd.choice([0, 500, 4000]), ordDiv=0, qualDiv=0, lt=0, st=0)
        if inv: inc.update(ordDiv=6000, qualDiv=5000, lt=rnd.choice([0, 12000, 70000]))
        it = rnd.random() < 0.35
        items = dict(ptax=rnd.choice([6000, 11000, 18000]), mort=rnd.choice([0, 9000, 24000]), don=rnd.choice([0, 900, 3000])) if it else {}
        a = ysp(ws, w, yk=yk)
        b = None
        if not one:
            wb = rnd.choice([0, 15000, 40000, 70000, 120000])
            b_ws = rnd.choice(["NY", "NJ"]) if wb else "none"
            b = ysp(b_ws, wb, yk=b_ws == "NY" and rnd.random() < 0.2)
            if status == "separate" and ws == "none" and b_ws == "none": a = ysp("NY", 52000)
        if items.get("don", 0) > 0.5 * (w + inc["interest"] + 1): items["don"] = 0
        ex = {}
        if status == "separate":
            ex["alloc"] = {k_: rnd.choice([0, 0.5, 1]) for k_ in ("investmentShareA", "propertyTaxShareA", "mortgageShareA", "donationShareA")}
            items.pop("don", None)   # donations stay off the random separate rows (60% of own AGI check)
        add(f"mixed {w // 1000}k {ws}{' (Yonkers job)' if yk else ''}, {nk} dependents", a, b, deps=ks, childcare=care, **inc, **items, **ex)
    return t


def nj_yonkers(y):
    """New Jersey home with a Yonkers job (draft sections 8A, 8E.2, 8E.3, 9A): about 30 per status."""
    t = []
    for status in ("joint", "single", "hoh", "separate"):
        P = f"NJY-{ST_LETTER[status]}"; one = status in ("single", "hoh"); n0 = len(t)
        def add(desc, a, b=None, deps=(), **k):
            ds = list(deps)
            if status == "hoh" and not ds: ds = [17]
            if status == "separate":
                ds = [dep(d, by=0) for d in ds]
                k.setdefault("alloc", {"investmentShareA": 1, "propertyTaxShareA": 1, "mortgageShareA": 1, "donationShareA": 1})
            r = T(f"{P}{len(t) - n0 + 1:03d}", desc, status, a, None if one else (b or ysp("NJ", 40000)), deps=ds, **k)
            r["input"]["home"] = "NJ"; t.append(r)
        for w in (8000, 10000, 10001, 20000, 20001, 30000, 30001, 45000, 90000, 180000, 400000, 1200000):
            add(f"Yonkers job {w:,} (only New York worker)", ysp("NY", w, yk=True), ysp("NJ", 50000), deps=(5,) if w < 100000 else ())
        for w in (25000, 60000, 150000):
            add(f"Yonkers job {w:,} + other New York job (two NJ-COJ schedules)", ysp("NY", w, yk=True), ysp("NY", 70000), deps=(3, 8))
            add(f"Yonkers job {w:,}, other spouse no job, kids 1/4", ysp("NY", w, yk=True), ysp("none", 0), deps=(1, 4))
        add("Yonkers job 40k, 401k 5k, health 3k, HSA 2k", ysp("NY", 40000, 5000, 3000, hsa=2000, yk=True), ysp("NJ", 30000), deps=(6,), cov="family")
        add("Yonkers job 22k, kids 2/6 (resident-basis credits above tax: cap)", ysp("NY", 22000, yk=True), ysp("none", 0), deps=(2, 6), childcare=3000)
        add("Yonkers job 120k, ptax 12k, mortgage 15k", ysp("NY", 120000, yk=True), ysp("NJ", 60000), ptax=12000, mort=15000)
        add("both spouses Yonkers jobs 50k / 35k", ysp("NY", 50000, yk=True), ysp("NY", 35000, yk=True), deps=(9,))
        add("Yonkers job 70k, investments", ysp("NY", 70000, yk=True), ysp("NJ", 20000), interest=3000, ordDiv=5000, qualDiv=4000, lt=10000)
        for k in range(8):
            w = (18000, 33000, 52000, 75000, 99000, 140000, 230000, 26000)[k]
            other = ("NJ", "NY", "none", "NJ", "NY", "NJ", "none", "NY")[k]
            add(f"Yonkers job {w:,} / other {other}", ysp("NY", w, yk=True), ysp(other, 0 if other == "none" else 45000), deps=((), (2,), (5, 11))[k % 3])
    return t


def home_rows(y):
    rows = []
    for home in ("NY", "NYC", "Yonkers"):
        for st in ("joint", "single", "hoh", "separate"):
            rows += home_set(y, home, st)
    return rows + nj_yonkers(y)


def check_inputs(rows, y):
    """Keep every household inside the validation limits (spec section 3), so no clamp changes what the tools get."""
    for r in rows:
        inp = r["input"]; st = inp.get("filingStatus", "joint")
        people = inp["spouses"][:1] if st in ("single", "hoh") else inp["spouses"]
        for s in people:
            pre = s["k401"] + s["healthPremiums"] + s.get("hsa", 0) + s.get("healthFsa", 0)
            assert pre <= s["salary"] or s["workState"] == "none" and pre == 0, (r["id"], "pre-tax above salary")
            assert s.get("healthFsa", 0) <= HFSA[y], (r["id"], "health FSA")
        assert inp["dcfsa"]["amount"] <= DCFSA[y], (r["id"], "dcfsa")
        assert inp["qualDividends"] <= inp["ordDividends"], (r["id"], "qualDividends")
        if inp["dcfsa"]["amount"]:
            s = inp["spouses"][inp["dcfsa"]["spouse"] if st not in ("single", "hoh") else 0]
            assert s["salary"] - s["k401"] - s["healthPremiums"] - s.get("hsa", 0) - s.get("healthFsa", 0) >= inp["dcfsa"]["amount"], (r["id"], "dcfsa above wages")
        cov = inp.get("hsaCoverage", "family")
        h = [(s.get("hsa", 0), s.get("age55") is True) for s in people]
        if cov == "self":
            assert all(c <= HSA_SELF[y] + (1000 if a else 0) for c, a in h), (r["id"], "hsa self")
        else:
            assert sum(c - (min(c, 1000) if a else 0) for c, a in h) <= HSA_FAM[y], (r["id"], "hsa family")
        for a in ("investmentShareA", "propertyTaxShareA", "mortgageShareA", "donationShareA"):
            v = inp.get("allocation", {}).get(a)
            assert v is None or 0 <= v <= 1, (r["id"], a)
        # donations at most 60% of AGI on each return (rough AGI: wages after 401(k) and investments)
        inv = inp["interest"] + inp["ordDividends"] + inp["stGains"] + inp["ltGains"]
        if st == "separate":
            al = inp.get("allocation", {})
            for i, s in enumerate(people):
                sh = al.get("investmentShareA", 0.5); sh = sh if i == 0 else 1 - sh
                dsh = al.get("donationShareA", 0.5); dsh = dsh if i == 0 else 1 - dsh
                agi = s["salary"] - s["k401"] - s["healthPremiums"] - s.get("hsa", 0) + inv * sh
                assert inp["donations"] * dsh <= 0.6 * agi + 1e-9, (r["id"], "donations above 60% of own AGI")
        else:
            agi = sum(s["salary"] - s["k401"] for s in people) + inv
            assert inp["donations"] <= 0.6 * agi, (r["id"], "donations above 60% of AGI")
    ids = [r["id"] for r in rows]
    assert len(ids) == len(set(ids)), "duplicate ids"


STATUSES = ("joint", "single", "hoh", "separate")


def all_rows(y):
    return matrix(y) + one_person(y, "single") + one_person(y, "hoh") + separate(y) + home_rows(y)


if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    for y in (2025, 2026):
        rows = all_rows(y)
        check_inputs(rows, y)
        for r in rows: r["input"]["year"] = y
        json.dump(rows, open(os.path.join(here, "out", f"scenarios_{y}.json"), "w"), indent=1)
        cnt = {s: sum(1 for r in rows if r["input"].get("filingStatus", "joint") == s and "home" not in r["input"]) for s in STATUSES}
        hc = {}
        for r in rows:
            if "home" in r["input"]:
                k = (r["id"].split("-")[0], r["input"].get("filingStatus", "joint")); hc[k] = hc.get(k, 0) + 1
        print(y, len(rows), "scenarios", cnt, "homes", hc)
