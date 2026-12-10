#!/usr/bin/env python3
"""Independent reference implementation of the NJ-resident / NY-worker MFJ tax computation.

Written only from docs/spec.md and research files 01-09 and 12 (payroll HSA). Used to cross-check
the engine. Decimal money everywhere; one half-up rounding helper (rhu). Research 09 rules replace
every earlier interpolated or derived stand-in (EIC table, IT-216/IT-215, Form 2441 Part III, ...).

Conventions chosen (see report / OPEN QUESTIONS):
- Values entering a form line are rounded to whole dollars half-up. A line that totals several
  raw amounts rounds the total once, never the parts (spec: General rounding rules). Worksheet-internal lines
  (NY tax computation worksheets, every QDCGT line before 25, SALT worksheet, charity floor, IRC 68
  worksheet, IT-196 line 40 worksheet) keep cents and only the result is rounded
  (research 03 Ambiguity 2, 07 Ambiguity 1, 01 Ambiguity 12, spec: Federal rules).

CLI: python3 ref.py < inputs.json  (JSON array of inputs) -> JSON array of outputs.
"""
import copy
import json
import sys
from decimal import Decimal, ROUND_HALF_UP, ROUND_CEILING, getcontext

getcontext().prec = 50
D = Decimal
ZERO = D(0)


def rhu(x, places=0):
    """The one rounding helper: round half up to `places` decimals."""
    return D(x).quantize(D(1).scaleb(-places), rounding=ROUND_HALF_UP)


def ceil_int(x):
    return D(x).to_integral_value(rounding=ROUND_CEILING)


def L(*vals):
    return [D(str(v)) for v in vals]


# ---------------------------------------------------------------------------
# PARAMS[year]: every year-specific number, with the research section it came from.
# ---------------------------------------------------------------------------
PARAMS = {
    2025: {
        # 01 s1, RP24-40 Table 1: (upper bound "not over", rate)
        "fed_brackets": [(D(23850), D("0.10")), (D(96950), D("0.12")), (D(206700), D("0.22")),
                         (D(394600), D("0.24")), (D(501050), D("0.32")), (D(751600), D("0.35")),
                         (None, D("0.37"))],
        # 01 s1 Tax Computation Worksheet MFJ 2025 (I1040-25 p.80): (not over, rate, subtract)
        "fed_tcw": [(D(206700), D("0.22"), D("10172.00")), (D(394600), D("0.24"), D("14306.00")),
                    (D(501050), D("0.32"), D("45874.00")), (D(751600), D("0.35"), D("60905.50")),
                    (None, D("0.37"), D("75937.50"))],
        "std": D(31500),                         # 01 s2 (RP25-32 sec 3.01)
        "ctc": D(2200),                           # 01 s3
        "ny_pease_threshold": D(408850),          # 03 s5
        "nonitemizer_charity_max": D(0),          # 05 F2: no 170(p) in 2025
        "charity_floor": D(0),                    # 05 F3: no floor in 2025
        "sec68": None,                            # 01 s5: IRC 68 starts 2026
        "salt_cap": D(40000), "salt_threshold": D(500000),   # 01 s4, 08 item 2
        "qd_zero_max": D(96700), "qd_15_max": D(600050),     # 07 s1 (RP24-40 3.03)
        # 07 s4 / 01 s9: AMT
        "amt_exemption": D(137000), "amt_phase_start": D(1252700), "amt_phase_rate": D("0.25"),
        "amt_break": D(239100), "amt_sub": D(4782),
        # 09 s1a EIC (RP24-40 sec .06), index = qualifying children 0,1,2,3+
        "eic_max": L(649, 4328, 7152, 8046), "eic_earned_amt": L(8490, 12730, 17880, 17880),
        "eic_start": L(17730, 30470, 30470, 30470), "eic_complete": L(26214, 57554, 64430, 68675),
        "eic_inv_limit": D(11950),
        "care_rate_kind": 2025,                   # 08 1a: 35% to 20%
        "dcfsa_limit": D(5000),                   # 09 s10 Form 2441 line 21 (2025)
        "k401_limit": D(23500),                   # 08 item 7a
        "hsa_self": D(4300), "hsa_family": D(8550),          # 12 Table A (RP24-25 sec 2.01(1))
        "health_fsa_limit": D(3300),              # spec: Year parameters (Rev. Proc. 2024-40 sec. 3.16, IRC 125(i))
        # 02 s1-s4 payroll
        "ss_base": D(176100),
        "ny_pfl_rate": D("0.00388"), "ny_pfl_max": D("354.53"),
        "nj_ui_base": D(43300), "nj_tdi_rate": D("0.0023"), "nj_fli_rate": D("0.0033"),
        "nj_tdi_fli_base": D(165400),
        # 03 s2 NY rate schedule 2025 (IT-203-I p.40)
        "ny_rates": L("0.04", "0.045", "0.0525", "0.055", "0.06", "0.0685", "0.0965", "0.103", "0.109"),
        "ny_bases": L(0, 686, 976, 1202, 8553, 18252, 143754, 418263, 2478263),
        # 03 s3.1 worksheets 2025
        "ny_ws1_rate": D("0.055"),
        "ny_ws": [(D(161550), D(323200), D(333), D(807)), (D(323200), D(2155350), D(1140), D(2747)),
                  (D(2155350), D(5000000), D(3887), D(60350)), (D(5000000), D(25000000), D(64237), D(32500))],
        "ny_ws6_rate": D("0.109"),
        "ny_care_credit": True,                   # 08 1c: IT-216 exists for nonresidents in 2025
        # 04 s6 NJ child tax credit 2025 tiers (line 42 not over X -> per child)
        "nj_ctc": [(D(30000), D(1000)), (D(40000), D(800)), (D(50000), D(600)), (D(60000), D(400)),
                   (D(80000), D(200))],
    },
    2026: {
        # 01 s1, RP25-32 Table 1
        "fed_brackets": [(D(24800), D("0.10")), (D(100800), D("0.12")), (D(211400), D("0.22")),
                         (D(403550), D("0.24")), (D(512450), D("0.32")), (D(768700), D("0.35")),
                         (None, D("0.37"))],
        # 01 s1 TCW 2026 (P1040-26 p.14)
        "fed_tcw": [(D(100800), D("0.12"), D("496.00")), (D(211400), D("0.22"), D("10576.00")),
                    (D(403550), D("0.24"), D("14804.00")), (D(512450), D("0.32"), D("47088.00")),
                    (D(768700), D("0.35"), D("62461.50")), (None, D("0.37"), D("77835.50"))],
        "std": D(32200),                          # 01 s2 (RP25-32 4.14)
        "ctc": D(2200),                           # 01 s3
        "ny_pease_threshold": D(408850),          # 03 s5 (2026 unpublished -> provisional, 05 Amb.6)
        "nonitemizer_charity_max": D(2000),       # 05 F2 (170(p) MFJ)
        "charity_floor": D("0.005"),              # 05 F3 (170(b)(1)(I))
        "sec68": (D(768700), D("0.054")),         # 01 s5 / 05 F4: IRS worksheet 5.4% (SPEC rule 5)
        "salt_cap": D(40400), "salt_threshold": D(505000),   # 01 s4, 08 item 2
        "qd_zero_max": D(98900), "qd_15_max": D(613700),     # 07 s1 (RP25-32 4.03)
        "amt_exemption": D(140200), "amt_phase_start": D(1000000), "amt_phase_rate": D("0.50"),
        "amt_break": D(244500), "amt_sub": D(4890),          # 07 s4
        "eic_max": L(664, 4427, 7316, 8231), "eic_earned_amt": L(8680, 13020, 18290, 18290),
        "eic_start": L(18140, 31160, 31160, 31160), "eic_complete": L(26820, 58863, 65899, 70244),
        "eic_inv_limit": D(12200),                # 09 s1a (RP25-32 sec .06)
        "care_rate_kind": 2026,                   # 08 1a: 50/35/20
        "dcfsa_limit": D(7500),                   # 09 s10 Form 2441 line 21 (2026 draft)
        "k401_limit": D(24500),                   # 08 item 7a
        "hsa_self": D(4400), "hsa_family": D(8750),          # 12 Table A (RP25-19 sec 2.01(1))
        "health_fsa_limit": D(3400),              # spec: Year parameters (Rev. Proc. 2025-32 sec. 4.15, IRC 125(i))
        "ss_base": D(184500),                     # 02 s1
        "ny_pfl_rate": D("0.00432"), "ny_pfl_max": D("411.91"),
        "nj_ui_base": D(44800), "nj_tdi_rate": D("0.0019"), "nj_fli_rate": D("0.0023"),
        "nj_tdi_fli_base": D(171100),             # 02 s3
        # 03 s2 NY 2026 statute (Ch.59 L.2025 Part B)
        "ny_rates": L("0.039", "0.044", "0.0515", "0.054", "0.059", "0.0685", "0.0965", "0.103", "0.109"),
        "ny_bases": L(0, 669, 953, 1174, 8391, 17928, 143430, 417939, 2477939),
        # 03 s3.2 (d-5) constants mapped on 2025 worksheet layout (derived)
        "ny_ws1_rate": D("0.054"),
        "ny_ws": [(D(161550), D(323200), D(333), D(807)), (D(323200), D(2155350), D(1140), D(3071)),
                  (D(2155350), D(5000000), D(4211), D(60350)), (D(5000000), D(25000000), D(64561), D(32500))],
        "ny_ws6_rate": D("0.109"),
        "ny_care_credit": False,                  # 08 1c: no NY credit for nonresidents in 2026
        "nj_ctc": [(D(30000), D(1250)), (D(40000), D(1000)), (D(50000), D(750)), (D(60000), D(500)),
                   (D(80000), D(250))],           # 04 s6 (I-2026 p.44)
    },
}

# Year-independent figures
COMMON = {
    # 01 s3: CTC / ODC / ACTC
    "odc": D(500), "ctc_threshold": D(400000), "actc_per_child": D(1700),
    "actc_floor": D(2500), "actc_rate": D("0.15"), "actc_part2b": D(5100),
    "salt_floor": D(10000), "salt_rate": D("0.30"),   # 01 s4
    "charity_agi_limit": D("0.60"),                   # 05 F1
    "hsa_catchup": D(1000),                           # 12 Table A (IRC 223(b)(3)(B)), per spouse 55+
    "niit_rate": D("0.038"), "niit_threshold": D(250000),   # 07 s3
    "care_cap1": D(3000), "care_cap2": D(6000),       # 08 1a
    # 02 payroll
    "ss_rate": D("0.062"), "med_rate": D("0.0145"), "addl_rate": D("0.009"),
    "addl_threshold": D(250000), "addl_withhold": D(200000),
    "ny_dbl_rate": D("0.005"), "ny_dbl_max": D("31.20"),
    "nj_ui_rate": D("0.003825"), "nj_wf_rate": D("0.000425"),
    # 03 NY
    "ny_std": D(16050), "ny_dep_exemption": D(1000), "ny_table_limit": D(65000),
    "ny_agi_ws_limit": D(107650), "ny_ws1_stop": D(157650), "ny_ws6_agi": D(25000000),
    "ny_eic_rate": D("0.30"),          # 09 s3 (IT-215 line 11, 2025 form)
    # 09 s1a: IRC 32(b)(1) statutory percentages, index = qualifying children 0,1,2,3+
    "eic_credit_pct": L("0.0765", "0.34", "0.40", "0.45"),
    "eic_phaseout_pct": L("0.0765", "0.1598", "0.2106", "0.2106"),
    "ny_care_plan_max": D(5000),       # 09 s2 IT-216 Worksheet 1 line 11 (2025)
    "ny_care_caps": {1: D(3000), 2: D(6000), 3: D(7500), 4: D(8500)}, "ny_care_cap5": D(9000),  # 09 s2 line 5
    # 04 NJ (identical 2025 and 2026)
    "nj_schedule": [(D(20000), D("0.014"), D(0)), (D(50000), D("0.0175"), D(70)),
                    (D(70000), D("0.0245"), D(420)), (D(80000), D("0.035"), D("1154.50")),
                    (D(150000), D("0.05525"), D(2775)), (D(500000), D("0.0637"), D("4042.50")),
                    (D(1000000), D("0.0897"), D("17042.50")), (None, D("0.1075"), D("34842.50"))],
    "nj_personal": D(1000), "nj_dependent": D(1500), "nj_college": D(1000),
    "nj_prop_max": D(15000), "nj_prop_credit": D(50), "nj_filing_threshold": D(20000),
    "nj_eitc_rate": D("0.40"),
    "nj_care_tiers": [(D(30000), D("0.50")), (D(60000), D("0.40")), (D(90000), D("0.30")),
                      (D(120000), D("0.20")), (D(150000), D("0.10"))],
    "nj_ctc_max_line42": D(80000),
}
C = COMMON

NY_THRESH = L(17150, 23600, 27900, 161550, 323200, 2155350, 5000000, 25000000)

# 09 s3 (IT-203-I p.20 table 2, MFJ): NYS household credit keyed on federal AGI ("over"/"but not over";
# first row includes 0 and negative FAGI, Note 2); household size 1..7, then + column per person over 7.
NY_HOUSEHOLD = [
    (D(5000), [90, 105, 120, 135, 150, 165, 180], 15),
    (D(6000), [75, 90, 105, 120, 135, 150, 165], 15),
    (D(7000), [65, 80, 95, 110, 125, 140, 155], 15),
    (D(20000), [60, 75, 90, 105, 120, 135, 150], 15),
    (D(22000), [60, 70, 80, 90, 100, 110, 120], 10),
    (D(25000), [50, 60, 70, 80, 90, 100, 110], 10),
    (D(28000), [40, 45, 50, 55, 60, 65, 70], 5),
    (D(32000), [20, 25, 30, 35, 40, 45, 50], 5),
]

# 09 s2: IT-216 (2025) tables, embedded verbatim from tests/oracle-data/it216-2025.json (IT-216-I p.5, p.7).
# Bands are "Over" (exclusive) to "But not over" (inclusive); the first band covers any amount up to its
# limit including zero or negative; None = no limit.
IT216_LINE10 = [  # keyed on federal AGI (IT-203 line 19)
    (15000, ".35"), (17000, ".34"), (19000, ".33"), (21000, ".32"), (23000, ".31"), (25000, ".30"),
    (27000, ".29"), (29000, ".28"), (31000, ".27"), (33000, ".26"), (35000, ".25"), (37000, ".24"),
    (39000, ".23"), (41000, ".22"), (43000, ".21"), (None, ".20"),
]
IT216_LINE13 = [  # keyed on NY AGI (IT-203 line 32)
    (25000, "1.100"), (25200, "1.099"), (25400, "1.098"), (25600, "1.097"), (25800, "1.095"), (26000, "1.094"),
    (26200, "1.093"), (26400, "1.091"), (26600, "1.090"), (26800, "1.089"), (27000, "1.087"), (27200, "1.086"),
    (27400, "1.085"), (27600, "1.083"), (27800, "1.082"), (28000, "1.081"), (28200, "1.079"), (28400, "1.078"),
    (28600, "1.077"), (28800, "1.075"), (29000, "1.074"), (29200, "1.073"), (29400, "1.071"), (29600, "1.070"),
    (29800, "1.069"), (30000, "1.067"), (30200, "1.066"), (30400, "1.065"), (30600, "1.063"), (30800, "1.062"),
    (31000, "1.061"), (31200, "1.059"), (31400, "1.058"), (31600, "1.057"), (31800, "1.055"), (32000, "1.054"),
    (32200, "1.053"), (32400, "1.051"), (32600, "1.050"), (32800, "1.049"), (33000, "1.047"), (33200, "1.046"),
    (33400, "1.045"), (33600, "1.043"), (33800, "1.042"), (34000, "1.041"), (34200, "1.039"), (34400, "1.038"),
    (34600, "1.037"), (34800, "1.035"), (35000, "1.034"), (35200, "1.033"), (35400, "1.031"), (35600, "1.030"),
    (35800, "1.029"), (36000, "1.027"), (36200, "1.026"), (36400, "1.025"), (36600, "1.023"), (36800, "1.022"),
    (37000, "1.021"), (37200, "1.019"), (37400, "1.018"), (37600, "1.017"), (37800, "1.015"), (38000, "1.014"),
    (38200, "1.013"), (38400, "1.011"), (38600, "1.010"), (38800, "1.009"), (39000, "1.007"), (39200, "1.006"),
    (39400, "1.005"), (39600, "1.003"), (39800, "1.002"), (40000, "1.001"), (50000, "1.000"), (50200, "1.162"),
    (50400, "1.150"), (50600, "1.137"), (50800, "1.125"), (51000, "1.112"), (51200, "1.099"), (51400, "1.088"),
    (51600, "1.075"), (51800, "1.062"), (52000, "1.050"), (52200, "1.037"), (52400, "1.025"), (52600, "1.013"),
    (52800, "1.000"), (53000, "0.987"), (53200, "0.975"), (53400, "0.963"), (53600, "0.950"), (53800, "0.938"),
    (54000, "0.925"), (54200, "0.912"), (54400, "0.901"), (54600, "0.888"), (54800, "0.875"), (55000, "0.863"),
    (55200, "0.927"), (55400, "0.913"), (55600, "0.900"), (55800, "0.886"), (56000, "0.872"), (56200, "0.859"),
    (56400, "0.845"), (56600, "0.831"), (56800, "0.819"), (57000, "0.805"), (57200, "0.791"), (57400, "0.778"),
    (57600, "0.764"), (57800, "0.750"), (58000, "0.737"), (58200, "0.723"), (58400, "0.709"), (58600, "0.696"),
    (58800, "0.682"), (59000, "0.668"), (59200, "0.656"), (59400, "0.642"), (59600, "0.628"), (59800, "0.615"),
    (60000, "0.601"), (60200, "1.070"), (60400, "1.047"), (60600, "1.022"), (60800, "0.996"), (61000, "0.973"),
    (61200, "0.947"), (61400, "0.922"), (61600, "0.899"), (61800, "0.873"), (62000, "0.848"), (62200, "0.824"),
    (62400, "0.799"), (62600, "0.773"), (62800, "0.750"), (63000, "0.724"), (63200, "0.699"), (63400, "0.676"),
    (63600, "0.650"), (63800, "0.625"), (64000, "0.601"), (64200, "0.576"), (64400, "0.550"), (64600, "0.527"),
    (64800, "0.502"), (65000, "0.476"), (150000, "0.600"), (None, "0.200"),
]


def band_lookup(table, x):
    """Over (exclusive) / but not over (inclusive) lookup in an IT-216 style table."""
    x = D(x)
    for not_over, dec in table:
        if not_over is None or x <= not_over:
            return D(dec)


# ---------------------------------------------------------------------------
# Federal tax on ordinary income (01 s1)
# ---------------------------------------------------------------------------
def fed_rate_schedule(year, x):
    tax, lower = ZERO, ZERO
    for upper, rate in PARAMS[year]["fed_brackets"]:
        if upper is None or x <= upper:
            return tax + (x - lower) * rate
        tax += (upper - lower) * rate
        lower = upper


def fed_table_midpoint(x):
    if x < 5:
        return D("2.5")
    if x < 15:
        return D(10)
    if x < 25:
        return D(20)
    if x < 3000:
        return (x // 25) * 25 + D("12.5")
    return (x // 50) * 50 + 25


def fed_tax(year, ti, keep_cents=False):
    """Tax Table (midpoint rule, whole dollars) below 100,000, Tax Computation Worksheet at/above.
    keep_cents: return the unrounded TCW amount (QDCGT lines 22/24, spec: Federal rules)."""
    ti = D(ti)
    if ti <= 0:
        return ZERO
    if ti < 100000:
        return rhu(fed_rate_schedule(year, fed_table_midpoint(ti)))
    for upper, rate, sub in PARAMS[year]["fed_tcw"]:
        if upper is None or ti <= upper:
            return ti * rate - sub if keep_cents else rhu(ti * rate - sub)


def qdcgt(year, ti, qd, ltg):
    """Qualified Dividends and Capital Gain Tax Worksheet (07 s1). ltg = min(Sch D 15, 16)."""
    p = PARAMS[year]
    w = {}
    w[1] = ti
    w[2] = qd
    w[3] = ltg
    w[4] = w[2] + w[3]
    w[5] = max(ZERO, w[1] - w[4])
    w[6] = p["qd_zero_max"]
    w[7] = min(w[1], w[6])
    w[8] = min(w[5], w[7])
    w[9] = w[7] - w[8]
    w[10] = min(w[1], w[4])
    w[11] = w[9]
    w[12] = w[10] - w[11]
    w[13] = p["qd_15_max"]
    w[14] = min(w[1], w[13])
    w[15] = w[5] + w[9]
    w[16] = max(ZERO, w[14] - w[15])
    w[17] = min(w[12], w[16])
    w[18] = w[17] * D("0.15")            # cents kept (07 Amb.1)
    w[19] = w[9] + w[17]
    w[20] = w[10] - w[19]
    w[21] = w[20] * D("0.20")
    # spec: Federal rules (capital gain worksheet): cents kept on every line (Table values are whole dollars by construction);
    # only line 25 is rounded half-up.
    w[22] = fed_tax(year, w[5], keep_cents=True)
    w[23] = w[18] + w[21] + w[22]
    w[24] = fed_tax(year, w[1], keep_cents=True)
    w[25] = rhu(min(w[23], w[24]))
    return w


def amt_2628(year, x):
    p = PARAMS[year]
    if x <= p["amt_break"]:
        return x * D("0.26")
    return x * D("0.28") - p["amt_sub"]


def form6251(year, agi, line14, line2a, uses_qdcgt, qw, regular_tax):
    """Form 6251 (07 s4). Senior deduction not modelled (out of scope), so 1a = line 14."""
    p = PARAMS[year]
    l1b = agi - line14
    l4 = l1b + line2a
    excess = max(ZERO, l4 - p["amt_phase_start"])
    l5 = max(ZERO, rhu(p["amt_exemption"] - excess * p["amt_phase_rate"]))
    l6 = max(ZERO, l4 - l5)
    if l6 == 0:
        return {"amti": l4, "exemption": l5, "l6": l6, "l7": ZERO, "amt": ZERO}
    if uses_qdcgt:
        f = {12: l6, 13: qw[4], 14: ZERO}
        f[15] = f[13]
        f[16] = min(f[12], f[15])
        f[17] = f[12] - f[16]
        f[18] = rhu(amt_2628(year, f[17]))
        f[19] = p["qd_zero_max"]
        f[20] = qw[5]
        f[21] = max(ZERO, f[19] - f[20])
        f[22] = min(f[12], f[13])
        f[23] = min(f[21], f[22])
        f[24] = f[22] - f[23]
        f[25] = p["qd_15_max"]
        f[26] = f[21]
        f[27] = qw[5]
        f[28] = f[26] + f[27]
        f[29] = max(ZERO, f[25] - f[28])
        f[30] = min(f[24], f[29])
        f[31] = rhu(f[30] * D("0.15"))
        f[32] = f[23] + f[30]
        if f[32] == f[12]:
            f[34] = ZERO
        else:
            f[33] = f[22] - f[32]
            f[34] = rhu(f[33] * D("0.20"))
        f[38] = f[18] + f[31] + f[34]
        f[39] = rhu(amt_2628(year, f[12]))
        l7 = min(f[38], f[39])
    else:
        l7 = rhu(amt_2628(year, l6))
    l9 = l7
    return {"amti": l4, "exemption": l5, "l6": l6, "l7": l7, "amt": max(ZERO, l9 - regular_tax)}


def salt_limit(year, line5d, magi):
    """Schedule A SALT worksheet (01 s4). Cents kept inside, result rounded."""
    p = PARAMS[year]
    if line5d <= C["salt_floor"]:
        return rhu(line5d)
    l7 = max(ZERO, magi - p["salt_threshold"]) * C["salt_rate"]
    l9 = max(p["salt_cap"] - l7, C["salt_floor"])
    return rhu(min(l9, line5d))


def schedule_a(year, agi, salt_capped, mortgage, cash):
    """Itemized total after charity floor and IRC 68 (01 s5, 05 F3/F4). Returns dict."""
    p = PARAMS[year]
    if p["charity_floor"] > 0:   # spec: Federal rules: gift line whole dollars first, floor keeps cents
        charity = max(ZERO, rhu(rhu(cash) - agi * p["charity_floor"]))
    else:
        charity = rhu(cash)
    l1 = salt_capped + mortgage + charity
    total = l1
    if p["sec68"] is not None:
        start, rate = p["sec68"]
        l6 = max(ZERO, agi - start)      # line 4 = AGI - (13a+13b), both 0 here
        l7 = min(l1, l6)
        total = rhu(l1 - l7 * rate)
    return {"charity": charity, "pre68": l1, "total": total}


def deduction_choice(year, agi, salt_capped, mortgage, cash):
    """Larger of itemized and standard (+170(p) in 2026). Tie -> standard."""
    p = PARAMS[year]
    sa = schedule_a(year, agi, salt_capped, mortgage, cash)
    nonitem = min(rhu(cash), p["nonitemizer_charity_max"])
    std_total = p["std"] + nonitem
    itemize = sa["total"] > std_total
    ded = sa["total"] if itemize else std_total
    return {"sa": sa, "nonitem": nonitem, "std_total": std_total, "itemize": itemize,
            "deduction": ded, "ti": max(ZERO, agi - ded)}


def care_rate(year, agi):
    """Form 2441 line 8 decimal (08 1a formula, verified there against both IRS tables)."""
    kind = PARAMS[year]["care_rate_kind"] if year in PARAMS else year
    s1 = min(D(15), ceil_int(max(ZERO, agi - 15000) / 2000))
    if kind == 2025:
        return D("0.35") - D("0.01") * s1
    s2 = min(D(15), ceil_int(max(ZERO, agi - 150000) / 4000))
    return D("0.50") - D("0.01") * s1 - D("0.01") * s2


def eic_table(year, n_children, amount):
    """EIC Table cell, MFJ column (09 s1b verified rule): $50 bands [at_least, less_than), credit at the
    band midpoint (first band m = 25; the footnote sub-band [lo, completed phaseout) uses its own midpoint),
    round half up, floored at 0; a band strictly containing the earned income amount or the threshold
    phaseout amount shows the maximum credit. At or above the completed phaseout amount: 0."""
    p = PARAMS[year]
    k = min(n_children, 3)
    x = D(amount)
    mx, ea, st, cp = p["eic_max"][k], p["eic_earned_amt"][k], p["eic_start"][k], p["eic_complete"][k]
    if x < 1 or x >= cp:
        return ZERO
    lo = (x // 50) * 50
    hi = lo + 50
    if lo < ea < hi or lo < st < hi:
        return mx
    top = cp if lo < cp < hi else hi
    m = (lo + top) / 2
    c = min(C["eic_credit_pct"][k] * m, mx) - C["eic_phaseout_pct"][k] * max(ZERO, m - st)
    return max(ZERO, rhu(c))


def eic_amount(year, n_children, earned, agi, inv_income):
    """EIC Worksheet A, MFJ (09 s1b). Both spouses assumed 25-64 (spec: Scope and what is not covered)."""
    p = PARAMS[year]
    if inv_income > p["eic_inv_limit"] or earned <= 0:
        return ZERO
    st = p["eic_start"][min(n_children, 3)]
    l2 = eic_table(year, n_children, earned)
    if agi == earned or agi < st:
        return l2
    return min(l2, eic_table(year, n_children, agi))


def sch8812_line21(pay, addl_tax, addl_withheld):
    """Schedule 8812 line 21 via the I8812 Additional Medicare Tax and RRTA Tax Worksheet (spec:
    Federal rules, Schedule 8812 Part II-B): 1 SS withheld (box 4) + 2 Medicare withheld (box 6, incl. Additional Medicare withheld)
    + 3 Form 8959 line 7 (the tax) - 5 Additional Medicare withheld (Form 8959 line 22).
    spec: Federal rules, Schedule 8812 line 21: per-spouse box 4 / box 6 in cents, one whole-dollar rounding of the total."""
    cents = sum((r["ss"] + r.get("box6", r["med"] + r["addl_wh"]) for r in pay), ZERO)
    return rhu(cents + addl_tax - addl_withheld)


def form2441_part3(year, benefits, expenses, earned_a, earned_b, n_persons, forfeited=ZERO):
    """Form 2441 Part III lines 12-31 for a W-2 couple (09 s10). benefits = W-2 box 10 within the
    statutory limit (already clamped), no grace-period carryover; forfeited = line 14."""
    p = PARAMS[year]
    f = {12: benefits, 13: ZERO, 14: forfeited}
    f[15] = f[12] + f[13] - f[14]
    f[16] = expenses
    f[17] = min(f[15], f[16])
    f[18], f[19] = earned_a, earned_b
    f[20] = max(ZERO, min(f[17], f[18], f[19]))
    f[21] = p["dcfsa_limit"]
    f[22] = ZERO
    f[23] = f[15] - f[22]
    f[24] = ZERO
    f[25] = min(f[20], f[21])
    f[26] = max(ZERO, f[23] - f[25])
    f[27] = C["care_cap1"] if n_persons == 1 else C["care_cap2"]
    f[28] = f[24] + f[25]
    f[29] = f[27] - f[28]
    f[30] = max(ZERO, expenses - f[28])
    f[31] = min(f[29], f[30]) if f[29] > 0 else ZERO
    return f


def form2441_credit(year, agi, n_persons, expenses, earned_a, earned_b, benefits, forfeited=ZERO,
                    part2_earned=None):
    """Form 2441 Part II lines 3-9 (before the tax limit). Returns (credit, line3, line8).
    earned_a/b = box 1 wages (Part III lines 18/19); part2_earned = Part II lines 4/5, each spouse's
    share of Form 1040 line 1z incl. line 26 (spec: Federal rules, Form 2441 Part II); defaults to earned_a/b."""
    if n_persons <= 0:
        return ZERO, ZERO, ZERO
    if benefits > 0:
        line3 = form2441_part3(year, benefits, expenses, earned_a, earned_b, n_persons, forfeited)[31]
    else:
        line3 = min(expenses, C["care_cap1"] if n_persons == 1 else C["care_cap2"])
    line4, line5 = part2_earned if part2_earned is not None else (earned_a, earned_b)
    line6 = max(ZERO, min(line3, line4, line5))
    line8 = care_rate(year, agi)
    return rhu(line6 * line8), line3, line8


# ---------------------------------------------------------------------------
# New York (03)
# ---------------------------------------------------------------------------
def ny_schedule(year, ti):
    """NY rate schedule with the published whole-dollar bases."""
    p = PARAMS[year]
    idx = sum(1 for t in NY_THRESH if ti > t)
    if idx == 0:
        return ti * p["ny_rates"][0]
    return p["ny_bases"][idx] + (ti - NY_THRESH[idx - 1]) * p["ny_rates"][idx]


def ny_cumulative(year, ti):
    """Unrounded cumulative bracket tax (used for the tax table, 03 s3.3)."""
    p = PARAMS[year]
    tax, lower = ZERO, ZERO
    for i, rate in enumerate(p["ny_rates"]):
        upper = NY_THRESH[i] if i < len(NY_THRESH) else None
        if upper is None or ti <= upper:
            return tax + (ti - lower) * rate
        tax += (upper - lower) * rate
        lower = upper


def ny_table(year, ti):
    if ti < 13:
        mid = D("6.5")
    elif ti < 25:
        mid = D(19)
    elif ti < 50:
        mid = D("37.5")
    else:
        mid = (ti // 50) * 50 + 25
    return rhu(ny_cumulative(year, mid))


def ny_line38(year, nyagi, ti):
    p = PARAMS[year]
    if ti <= 0:
        return ZERO
    if nyagi > C["ny_ws6_agi"]:
        return rhu(ti * p["ny_ws6_rate"])                     # WS6
    if nyagi <= C["ny_agi_ws_limit"]:
        if ti < C["ny_table_limit"]:
            return ny_table(year, ti)
        return rhu(ny_schedule(year, ti))
    if ti <= 161550:                                           # WS1
        l3 = ti * p["ny_ws1_rate"]
        if nyagi >= C["ny_ws1_stop"]:
            return rhu(l3)
        l4 = ny_schedule(year, ti)
        l5 = l3 - l4
        l7 = rhu((nyagi - C["ny_agi_ws_limit"]) / 50000, 4)
        return rhu(l4 + l5 * l7)
    for thr, upper, rb, ib in p["ny_ws"]:                      # WS2-WS5
        if thr < ti <= upper:
            l3 = ny_schedule(year, ti)
            l7 = min(nyagi - thr, D(50000))
            l8 = rhu(l7 / 50000, 4)
            return rhu(l3 + rb + ib * l8)
    raise ValueError("NY taxable income outside worksheet ranges")


def ny_household_credit(fagi, household_size):
    if fagi > 32000:
        return ZERO
    for upper, vals, inc in NY_HOUSEHOLD:
        if fagi <= upper:
            if household_size <= 7:
                return D(vals[household_size - 1])
            return D(vals[6] + inc * (household_size - 7))
    return ZERO


def it216(fagi, nyagi, n_persons, expenses, earned_a, earned_b, benefits):
    """IT-216 (2025) lines 3-14 for a full-year nonresident, MFJ (09 s2). Line 14 -> IT-203 line 41."""
    r = {}
    if n_persons <= 0:
        return {"l14": ZERO}
    cap = C["ny_care_caps"].get(n_persons, C["ny_care_cap5"])
    r["l3a"] = expenses
    if benefits > 0:                                 # Worksheet 1
        w7 = min(benefits, expenses)
        w10 = min(w7, earned_a, earned_b)
        w13 = min(w10, C["ny_care_plan_max"])
        w14 = cap - w13
        if w14 <= 0:
            return {"l3a": expenses, "ws1_14": w14, "l14": ZERO}
        w15 = max(ZERO, expenses - w13)
        r["l3b"] = min(w14, w15)
        r["l5"] = min(r["l3a"], r["l3b"], cap)
    else:
        r["l5"] = min(r["l3a"], cap)
    r["l8"] = max(ZERO, min(r["l5"], earned_a, earned_b))
    r["l10"] = band_lookup(IT216_LINE10, fagi)
    r["l11"] = rhu(r["l8"] * r["l10"])
    r["l13"] = band_lookup(IT216_LINE13, nyagi)
    r["l14"] = rhu(r["l11"] * r["l13"])
    return r


def it215(fed_eic, line38, household_credit):
    """IT-215 (2025) for a full-year nonresident (09 s3); line 16 -> IT-203 line 43, floored at 0."""
    l12 = rhu(fed_eic * C["ny_eic_rate"])
    wsb5 = max(ZERO, line38 - ZERO)                 # Worksheet B: resident / accumulation credits are 0
    l15 = min(wsb5, household_credit)
    return {"l12": l12, "l13": wsb5, "l14": household_credit, "l15": l15, "l16": max(ZERO, l12 - l15)}


def it196_line41(line5, ratio):
    """IT-196 line 41 via Worksheet 2 (09 s7): L6 = adjustment A, L7 = L6 x L3, L8 = L6 - L7."""
    l7 = rhu(line5 * ratio)
    return line5 - l7


def it196(year, fagi, nyagi, state_income_tax, property_tax, mortgage, charity):
    """NY itemized deduction, IT-196 (03 s5, 05 NY). Returns line 49 and parts."""
    line5 = rhu(state_income_tax)
    line9 = line5 + rhu(property_tax)
    line15 = rhu(mortgage)
    line19 = rhu(charity)
    l1 = line9 + line15 + line19
    pease = PARAMS[year]["ny_pease_threshold"]
    if fagi > pease and l1 > 0:
        l3 = l1                      # L2 items (medical, investment interest, casualty...) are 0
        l9 = min(l3 * D("0.80"), (fagi - pease) * D("0.03"))
        line40 = rhu(l1 - l9)
        ratio = rhu(l9 / l3, 4)
        line41 = it196_line41(line5, ratio)
    else:
        line40 = l1
        line41 = line5
    line45 = line40 - line41         # lines 43, 44 are 0
    if nyagi > 10000000:
        line47 = rhu(line19 * D("0.25"))
    elif nyagi > 1000000:
        line47 = rhu(line19 * D("0.50"))
    else:
        if nyagi <= 100000:
            l46 = ZERO
        elif nyagi <= 475000:
            l3 = nyagi - 200000
            if l3 <= 0:
                l46 = ZERO
            else:
                l5 = rhu(min(l3, D(50000)) / 50000, 4)
                l46 = rhu(l5 * line45 * D("0.25"))
        elif nyagi <= 525000:
            l2 = rhu(min(nyagi - 475000, D(50000)) / 50000, 4)
            l3 = line45 * D("0.25")
            l46 = rhu(l3 + l2 * l3)
        else:
            l46 = rhu(line45 * D("0.50"))
        line47 = line45 - l46
    return {"line19": line19, "line40": line40, "line41": line41, "line45": line45, "line49": line47}


# ---------------------------------------------------------------------------
# New Jersey (04)
# ---------------------------------------------------------------------------
def nj_schedule(x):
    for upper, rate, sub in C["nj_schedule"]:
        if upper is None or x <= upper:
            return x * rate - sub


def nj_cumulative(x):
    """Tax by cumulative brackets (rate x slice per bracket). Equals nj_schedule except $70,000-$80,000,
    where the printed subtraction 1,154.50 is $0.50 off the cumulative 1,155 (spec: New Jersey resident rules)."""
    tax, lower = ZERO, ZERO
    for upper, rate, _ in C["nj_schedule"]:
        top = x if upper is None else min(x, upper)
        if top > lower:
            tax += (top - lower) * rate
        if upper is None or x <= upper:
            return tax
        lower = upper


def nj_tax(x):
    x = D(x)
    if x <= 0:
        return ZERO
    if x < 100000:
        # Tax Table cells follow the cumulative brackets at the row midpoint; verified against every
        # filing-status-2 row of the 2025 and 2026 NJ-1040 Tax Tables (nj_table_2025/2026.json).
        return rhu(nj_cumulative((x // 50) * 50 + 25))
    return rhu(nj_schedule(x))


def coj_column(line1, line2, line6, box9a, tax=None):
    """Schedule NJ-COJ lines 3, 7, 8, 9 for one column (04 s7a)."""
    line3 = rhu(line1 / line2, 7) if line2 > 0 else ZERO
    line7 = nj_tax(line6) if tax is None else D(tax)
    line8 = rhu(line7 * line3)
    line9 = min(line8, box9a, line7)
    return {"line3": line3, "line7": line7, "line8": line8, "line9": line9}


def nj_coj_with_property(line1, line29, line39, deduction, box9a, eligible):
    """Schedule NJ-COJ col A/B + Worksheet I. Returns chosen lines."""
    line1 = min(line1, line29)
    colB = coj_column(line1, line29, line39, box9a)
    if eligible and deduction > 0:
        colA = coj_column(line1, line29, max(ZERO, line39 - deduction), box9a)
        w3a = colA["line7"] - colA["line9"]
        w3b = colB["line7"] - colB["line9"]
        if w3b - w3a >= 50:
            return {"use_deduction": True, "line41": deduction, "line42": max(ZERO, line39 - deduction),
                    "line43": colA["line7"], "line44": colA["line9"], "credit56": ZERO,
                    "colA": colA, "colB": colB, "wsI4": w3b - w3a, "line1": line1}
        return {"use_deduction": False, "line41": ZERO, "line42": line39, "line43": colB["line7"],
                "line44": colB["line9"], "credit56": C["nj_prop_credit"], "colA": colA, "colB": colB,
                "wsI4": w3b - w3a, "line1": line1}
    return {"use_deduction": False, "line41": ZERO, "line42": line39, "line43": colB["line7"],
            "line44": colB["line9"], "credit56": C["nj_prop_credit"] if eligible else ZERO,
            "colA": None, "colB": colB, "wsI4": None, "line1": line1}


def nj_care_credit(line42, fed_credit):
    for upper, pct in C["nj_care_tiers"]:
        if line42 <= upper:
            return rhu(fed_credit * pct)
    return ZERO


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
def _money(v, name, warnings):
    if v is None:
        return ZERO
    x = D(str(v))
    if x < 0:
        warnings.append("%s was negative; set to 0" % name)
        x = ZERO
    return x


def compute(inp, _with_savings=True):
    warnings = []
    year = int(inp.get("year"))
    if year not in PARAMS:
        raise ValueError("year must be 2025 or 2026")
    p = PARAMS[year]
    # spec: Options: a missing ny2026CharityUsesFederalFloor means false (NY gift line without the 0.5% floor)
    opts = {"ny2026CharityUsesFederalFloor": False, "niitStateTaxAllocation": "prorate"}
    opts.update(inp.get("options") or {})
    m = lambda v, n: _money(v, n, warnings)

    # ---------------- inputs and wage definitions (spec: Inputs, Wage definitions) ----------------
    raw_sp = list(inp.get("spouses") or [])[:2]
    while len(raw_sp) < 2:
        raw_sp.append({"workState": "none"})
    dc = inp.get("dcfsa") or {}
    dcfsa_req = m(dc.get("amount"), "dcfsa.amount")
    dcfsa_sp = dc.get("spouse", 0)
    dcfsa_sp = dcfsa_sp if dcfsa_sp in (0, 1) else 0
    if dcfsa_req > p["dcfsa_limit"]:                 # spec: Validation and clamps check 2
        warnings.append("dependent care FSA above the %s limit; clamped" % p["dcfsa_limit"])
        dcfsa_req = p["dcfsa_limit"]
    # spec: Inputs: hsaCoverage "family" | "self"; anything other than "self" (missing included) is "family"
    cov = "self" if inp.get("hsaCoverage") == "self" else "family"
    pre = []
    for i, s in enumerate(raw_sp):
        tag = "spouse %s" % "AB"[i]
        ws = s.get("workState", "none")
        if ws not in ("NY", "NJ", "none"):
            warnings.append("%s workState invalid; treated as none" % tag)
            ws = "none"
        salary = m(s.get("salary"), tag + " salary")
        if ws == "none" and salary > 0:
            warnings.append("%s has salary but no work state; salary ignored" % tag)
            salary = ZERO
        hsa = m(s.get("hsa"), tag + " hsa")
        age55 = s.get("age55") is True          # spec: Inputs: only exactly true counts
        # spec: Validation and clamps check 3: no payroll HSA without a job (workState none or salary 0)
        if hsa > 0 and (ws == "none" or salary == 0):
            warnings.append("%s HSA through payroll needs a salary; set to 0" % tag)
            hsa = ZERO
        pre.append({"tag": tag, "ws": ws, "salary": salary, "hsa": hsa, "age55": age55})

    # spec: Validation and clamps check 4: legal-limit clamp (research 12 Table A), run before the salary clamp.
    # k_i = catch-up part (own spouse only), b_i = part counted against the self / shared family limit.
    catch = [min(x["hsa"], C["hsa_catchup"]) if x["age55"] else ZERO for x in pre]
    basic = [x["hsa"] - catch[i] for i, x in enumerate(pre)]
    limit_msg = ("HSA contributions above the %s %s-coverage limit (plus $1,000 catch-up at 55+): the "
                 "excess is not counted. An excess left in the account is taxable and owes a 6%% excise tax "
                 "(not computed). The limit also counts employer contributions, which this calculator does "
                 "not include.")
    if cov == "self":
        allowed = [min(x["hsa"], p["hsa_self"] + (C["hsa_catchup"] if x["age55"] else ZERO)) for x in pre]
        for i, x in enumerate(pre):          # spec: Validation and clamps: one warning per reduced spouse
            if allowed[i] < x["hsa"]:
                warnings.append(x["tag"] + ": " + limit_msg % (p["hsa_self"], cov))
    else:
        F = p["hsa_family"]
        tot = basic[0] + basic[1]            # a spouse forced to 0 has b = 0, so uses none of the limit
        if tot <= F:
            allowed = [x["hsa"] for x in pre]
        else:
            # spec: Validation and clamps: the smaller b gets b x F / (bA + bB) rounded half-up to the cent, the larger
            # gets F minus that (total exactly F); equal b -> F / 2 each
            if basic[0] == basic[1]:
                share = [F / 2, F / 2]
            else:
                lo = 0 if basic[0] < basic[1] else 1
                share = [ZERO, ZERO]
                share[lo] = rhu(basic[lo] * F / tot, 2)
                share[1 - lo] = F - share[lo]
            allowed = [catch[i] + share[i] for i in range(2)]
            warnings.append(limit_msg % (F, cov))
    for i, x in enumerate(pre):
        x["hsa"] = allowed[i]

    sp = []
    for i, s in enumerate(raw_sp):
        tag, ws, salary, hsa = pre[i]["tag"], pre[i]["ws"], pre[i]["salary"], pre[i]["hsa"]
        k401 = m(s.get("k401"), tag + " k401")
        health = m(s.get("healthPremiums"), tag + " healthPremiums")
        # spec: Inputs, Validation and clamps check 6: own salary reduction into a health FSA. The limit is per plan year, so
        # an amount above it only warns and is used as entered; the salary clamp below still applies.
        hfsa = m(s.get("healthFsa"), tag + " healthFsa")
        if hfsa > p["health_fsa_limit"]:
            warnings.append("%s health FSA above the %d plan-year limit of $%s; used as entered."
                            % (tag[0].upper() + tag[1:], year, p["health_fsa_limit"]))
        dcf = dcfsa_req if i == dcfsa_sp else ZERO
        if k401 > p["k401_limit"]:
            warnings.append("%s 401(k) above the %s elective deferral limit" % (tag, p["k401_limit"]))
        # spec: Validation and clamps check 7: pre-tax total above salary -> reduce payroll
        # HSA, then health premiums, then health FSA, then dependent care FSA, then 401(k)
        excess = hsa + health + hfsa + dcf + k401 - salary
        if excess > 0:
            warnings.append("%s pre-tax amounts exceed salary; reduced (HSA, then health premiums, then "
                            "health FSA, then dependent care FSA, then 401(k))" % tag)
            cut = min(hsa, excess); hsa -= cut; excess -= cut
            cut = min(health, excess); health -= cut; excess -= cut
            cut = min(hfsa, excess); hfsa -= cut; excess -= cut
            cut = min(dcf, excess); dcf -= cut; excess -= cut
            cut = min(k401, excess); k401 -= cut; excess -= cut
        if i == dcfsa_sp:
            dcfsa_req = dcf
        wh = s.get("withheld") or {}
        withheld = {}
        for j in ("fed", "ny", "nj"):
            withheld[j] = None if wh.get(j) is None else m(wh.get(j), "%s withheld.%s" % (tag, j))
        # spec: Wage definitions: payroll HSA h is out of box 1 and SS / Medicare wages (12 Table B), and NOT
        # out of NJ wages (12 s4: NJ does not recognize HSAs; cafeteria salary reductions are NJ wages).
        # spec: Wage definitions: health FSA is treated exactly like health premiums (out of box 1, FICA and NY wages;
        # NJ wages keep it, TB-39(R) example 2; state payroll bases stay gross salary).
        box1 = salary - k401 - health - hfsa - hsa - dcf
        fica = salary - health - hfsa - hsa - dcf
        njw = salary - k401          # section 125 items (health, health FSA, DCFSA, payroll HSA) are NJ wages (04 s1a, 08 1b, 12 s4)
        # 09 s4 / spec: Wage definitions: NJ UI/WF/TDI/FLI and NY PFL use gross salary (401(k), section 125
        # and dependent care reductions all count as wages); NY DBL hits its weekly cap. HSA: 12 s5, s6.
        sp.append({"ws": ws, "salary": salary, "k401": k401, "health": health, "hfsa": hfsa, "dcf": dcf, "hsa": hsa,
                   "box1": box1, "fica": fica, "njw": njw, "withheld": withheld})
    dcfsa = dcfsa_req
    # spec: Validation and clamps check 9: one warning, numbers unchanged
    if sp[0]["hfsa"] + sp[1]["hfsa"] > 0 and sp[0]["hsa"] + sp[1]["hsa"] > 0:
        warnings.append("Health FSA and HSA both entered: a general-purpose health FSA normally blocks HSA "
                        "contributions for both spouses; only a limited-purpose FSA allows both.")

    deps = []
    for dd in inp.get("dependents") or []:
        age = int(dd.get("age", 0) or 0)
        if age < 0:
            warnings.append("dependent age negative; set to 0")
            age = 0
        # research 04 (NJ-1040 p.7 "Dependents Attending Colleges"): under 22, full-time, half of tuition paid; no
        # minimum age, so the flag counts at any age. Federal EIC: under 19 already qualifies, so it adds nothing there.
        deps.append({"age": age, "student": bool(dd.get("student"))})
    childcare = m(inp.get("childcare"), "childcare")
    interest = m(inp.get("interest"), "interest")
    orddiv = m(inp.get("ordDividends"), "ordDividends")
    qualdiv = m(inp.get("qualDividends"), "qualDividends")
    if qualdiv > orddiv:
        warnings.append("qualDividends exceed ordDividends; clamped")
        qualdiv = orddiv
    stg = m(inp.get("stGains"), "stGains")
    ltg = m(inp.get("ltGains"), "ltGains")
    donations = m(inp.get("donations"), "donations")
    proptax = m(inp.get("propertyTax"), "propertyTax")
    mortgage = m(inp.get("mortgageInterest"), "mortgageInterest")

    # ---------------- Form 2441 Part III (09 s10) -> Form 1040 line 1e ----------------
    n_care = sum(1 for d_ in deps if d_["age"] < 13)
    earned = [rhu(s["box1"]) for s in sp]           # W-2 box 1 per spouse (Form 2441 Part III lines 18/19)
    care_exp = childcare if n_care > 0 else ZERO    # qualified expenses need a qualifying person
    part3 = None
    line1e = ZERO
    forfeited = ZERO
    if dcfsa > 0:
        # spec: Validation and clamps check 11: FSA above qualified expenses is forfeited (Form 2441 line 14)
        forfeited = max(ZERO, rhu(dcfsa) - rhu(care_exp))
        if forfeited > 0:
            warnings.append("Dependent care FSA above your childcare costs is treated as forfeited")
        part3 = form2441_part3(year, rhu(dcfsa), rhu(care_exp), earned[0], earned[1], max(n_care, 1),
                               forfeited)
        line1e = part3[26]

    # ---------------- Form 1040 income lines ----------------
    # spec: General rounding rules, Wage definitions: line 1z = round(raw joint total); line 26 belongs to the
    # FSA spouse. Per-spouse raw wages feed the form-line totals; their roundings are display only (spec: Outputs).
    fed_raw = [s["box1"] + (line1e if i == dcfsa_sp else ZERO) for i, s in enumerate(sp)]
    l1z = rhu(sp[0]["box1"] + sp[1]["box1"] + line1e)
    fed_wages_sp = [rhu(x) for x in fed_raw]
    l2b = rhu(interest)
    l3a = rhu(qualdiv)
    l3b = rhu(orddiv)
    schd7, schd15 = rhu(stg), rhu(ltg)
    l7 = schd7 + schd15
    agi = l1z + l2b + l3b + l7
    if donations > agi * C["charity_agi_limit"]:
        warnings.append("donations above 60% of federal AGI; clamped (carryovers not modelled)")
        donations = agi * C["charity_agi_limit"]

    # ---------------- Payroll (02) ----------------
    pay = []
    for s in sp:
        r = {"ss": ZERO, "med": ZERO, "addl_wh": ZERO, "box6": ZERO, "ny_sdi": ZERO, "ny_pfl": ZERO,
             "nj_ui": ZERO, "nj_tdi": ZERO, "nj_fli": ZERO}
        if s["ws"] != "none":
            r["ss"] = rhu(min(s["fica"], p["ss_base"]) * C["ss_rate"], 2)
            r["med"] = rhu(s["fica"] * C["med_rate"], 2)
            r["addl_wh"] = rhu(max(ZERO, s["fica"] - C["addl_withhold"]) * C["addl_rate"], 2)
            # W-2 box 6 (spec: Federal rules, Schedule 8812 line 21): Medicare plus Additional Medicare withheld, one cent rounding
            r["box6"] = rhu(s["fica"] * C["med_rate"] +
                            max(ZERO, s["fica"] - C["addl_withhold"]) * C["addl_rate"], 2)
        g = s["salary"]   # state contributions on gross wages (02 Amb.1 default; OPEN QUESTION)
        if s["ws"] == "NY":
            r["ny_sdi"] = rhu(min(g * C["ny_dbl_rate"], C["ny_dbl_max"]), 2)
            r["ny_pfl"] = rhu(min(g * p["ny_pfl_rate"], p["ny_pfl_max"]), 2)
        elif s["ws"] == "NJ":
            ub = min(g, p["nj_ui_base"])
            r["nj_ui"] = rhu(ub * C["nj_ui_rate"], 2) + rhu(ub * C["nj_wf_rate"], 2)
            tb = min(g, p["nj_tdi_fli_base"])
            r["nj_tdi"] = rhu(tb * p["nj_tdi_rate"], 2)
            r["nj_fli"] = rhu(tb * p["nj_fli_rate"], 2)
        pay.append(r)
    state_contrib = sum(r["ny_sdi"] + r["ny_pfl"] + r["nj_ui"] + r["nj_tdi"] + r["nj_fli"] for r in pay)
    med_wages = rhu(sp[0]["fica"] + sp[1]["fica"])
    fed_addl = rhu(max(ZERO, med_wages - C["addl_threshold"]) * C["addl_rate"])
    fed_addl_wh = rhu(pay[0]["addl_wh"] + pay[1]["addl_wh"])

    # ---------------- EIC (09 s1, 07 s5) ----------------
    n_eic = sum(1 for d_ in deps if d_["age"] < 19 or (d_["student"] and d_["age"] < 24))
    inv_eic = l2b + l3b + max(ZERO, l7)
    fed_eic = eic_amount(year, n_eic, l1z, agi, inv_eic)   # earned income = Form 1040 line 1z

    # ---------------- Form 2441 Part II tentative credit (08 1a, 09 s10) ----------------
    # spec: Federal rules, Form 2441 Part II: lines 4/5 = each spouse's share of line 1z (box 1 + line 26 if theirs)
    part2_earned = (rhu(fed_raw[0]), rhu(fed_raw[1]))
    care_tent, care_line3, _ = form2441_credit(year, agi, n_care, rhu(childcare), earned[0], earned[1],
                                               rhu(dcfsa), forfeited, part2_earned)

    has_ny = any(s["ws"] == "NY" for s in sp)
    # spec: General rounding rules: IT-203 line 1 NY column = round(raw wages, incl. line 26, of the NY workers)
    ny_src_raw = [fed_raw[i] if s["ws"] == "NY" else ZERO for i, s in enumerate(sp)]
    ny_col_wages = rhu(ny_src_raw[0] + ny_src_raw[1])
    ny_src = [rhu(x) for x in ny_src_raw]           # display only (spec: Outputs)
    # NJ-COJ line 1 (spec: General rounding rules): min(NY column wages, round(raw NJ wages of the NY workers))
    nj_raw = [s["njw"] if s["ws"] != "none" else ZERO for s in sp]
    coj_line1 = min(ny_col_wages, rhu(sum((nj_raw[i] for i, s in enumerate(sp) if s["ws"] == "NY"), ZERO)))

    def juris_withheld(j):
        """Raw sum of both spouses' entries (cents kept); None when both are blank."""
        vals = [s["withheld"][j] for s in sp]
        if all(v is None for v in vals):
            return None
        return sum((v for v in vals if v is not None), ZERO)

    w_ny, w_nj, w_fed = juris_withheld("ny"), juris_withheld("nj"), juris_withheld("fed")

    # ---------------- NY return (03) ----------------
    def ny_return(state_inc):
        r = {k: ZERO for k in ("fagi", "src", "ded", "exempt", "ti", "l38", "credits", "base", "tax")}
        r["pct"], r["itemizes"] = ZERO, False
        if not has_ny:
            return r
        fed_col = agi
        ny_col = ny_col_wages
        r["fagi"], r["src"] = fed_col, ny_col
        if fed_col <= 0 or ny_col <= 0:
            return r
        nyagi = fed_col
        if p["charity_floor"] > 0 and opts.get("ny2026CharityUsesFederalFloor"):
            charity = max(ZERO, rhu(rhu(donations) - agi * p["charity_floor"]))
        else:
            charity = rhu(donations)
        itm = it196(year, agi, nyagi, state_inc, proptax, mortgage, charity)
        itemizes = itm["line49"] > C["ny_std"]
        l33 = itm["line49"] if itemizes else C["ny_std"]
        l34 = max(ZERO, nyagi - l33)
        l35 = C["ny_dep_exemption"] * len(deps)
        l37 = max(ZERO, l34 - l35)
        l38 = ny_line38(year, nyagi, l37)
        l39 = ny_household_credit(agi, len(deps) + 2)
        l40 = max(ZERO, l38 - l39)
        l41 = ZERO
        r["it216"] = None
        if p["ny_care_credit"] and n_care > 0:
            # spec: New York nonresident rules, IT-216: earned income = IT-203 line 1 share, which includes line 1e
            # (each spouse's own share, round(raw); min() over both is order-independent)
            r["it216"] = it216(agi, nyagi, n_care, rhu(childcare), rhu(fed_raw[0]), rhu(fed_raw[1]),
                               rhu(dcfsa))
            l41 = r["it216"]["l14"]
        l42 = max(ZERO, l40 - l41)
        r["it215"] = it215(fed_eic, l38, l39) if fed_eic > 0 else None
        l43 = r["it215"]["l16"] if r["it215"] else ZERO
        l44 = max(ZERO, l42 - l43)
        pct = rhu(ny_col / fed_col, 4)
        r.update({"ded": l33, "itemizes": itemizes, "exempt": l35, "ti": l37, "l38": l38,
                  "credits": l38 - l44, "base": l44, "pct": pct, "tax": rhu(l44 * pct)})
        return r

    # ---------------- NJ return (04) ----------------
    # NJ line 15 = round(raw sum) (spec: General rounding rules); per-spouse keys are display only (spec: Outputs).
    nj_l15 = rhu(nj_raw[0] + nj_raw[1])
    nj_wages = [rhu(x) for x in nj_raw]
    nj_l29 = nj_l15 + rhu(interest) + rhu(orddiv) + rhu(stg + ltg)
    nj_l13 = 2 * C["nj_personal"] + C["nj_dependent"] * len(deps) + \
        C["nj_college"] * sum(1 for d_ in deps if d_["student"] and d_["age"] < 22)
    nj_l39 = max(ZERO, nj_l29 - nj_l13)
    prop_elig = proptax > 0 and nj_l29 > C["nj_filing_threshold"]
    prop_ded = min(rhu(proptax), C["nj_prop_max"]) if prop_elig else ZERO

    def nj_return(ny, fed_care):
        if has_ny:
            line1 = coj_line1
            res = nj_coj_with_property(line1, nj_l29, nj_l39, prop_ded, ny["tax"], prop_elig)
        else:
            if prop_elig:
                a, b = nj_tax(max(ZERO, nj_l39 - prop_ded)), nj_tax(nj_l39)
                use = b - a >= 50
            else:
                use = False
            l42 = max(ZERO, nj_l39 - prop_ded) if use else nj_l39
            res = {"use_deduction": use, "line41": prop_ded if use else ZERO, "line42": l42,
                   "line43": nj_tax(l42), "line44": ZERO,
                   "credit56": C["nj_prop_credit"] if (prop_elig and not use) else ZERO, "line1": ZERO}
        if nj_l29 <= C["nj_filing_threshold"]:
            # spec: New Jersey resident rules, no-tax threshold (N.J.S.A. 54A:2-4, research 13): line 29 <= 20,000 owes no tax, so line 43 = 0
            # and the COJ credit (capped at line 43) = 0; line 42 stays as computed. Property tax eligibility via prop_elig above.
            res.update({"line43": ZERO, "line44": ZERO})
        l42 = res["line42"]
        l50 = max(ZERO, res["line43"] - res["line44"])
        n_young = sum(1 for d_ in deps if d_["age"] <= 5)
        ctc = ZERO
        if l42 <= C["nj_ctc_max_line42"]:
            for upper, amt in p["nj_ctc"]:
                if l42 <= upper:
                    ctc = amt * n_young
                    break
        # spec: New Jersey resident rules: 40% of the federal EIC in every case (the flat amount is only for filers
        # failing the federal age test; both spouses are assumed 25 to 64)
        eitc = rhu(fed_eic * C["nj_eitc_rate"])
        care = nj_care_credit(l42, fed_care)
        res.update({"l50": l50, "ctc": ctc, "eitc": eitc, "care": care,
                    "total": l50 - res["credit56"] - eitc - care - ctc})
        return res

    # ---------------- Federal return (01, 05, 07) ----------------
    n_ctc = sum(1 for d_ in deps if d_["age"] < 17)
    n_odc = len(deps) - n_ctc
    uses_qdcgt = l3a > 0 or (schd15 > 0 and l7 > 0)

    def fed_return(state_inc):
        f = {}
        l5a = rhu(state_inc)
        l5b = rhu(proptax)
        l5d = l5a + l5b
        l5e = salt_limit(year, l5d, agi)
        dch = deduction_choice(year, agi, l5e, rhu(mortgage), donations)
        ti = dch["ti"]
        if uses_qdcgt:
            qw = qdcgt(year, ti, l3a, min(schd15, l7))
            tax16 = qw[25]
        else:
            qw = None
            tax16 = fed_tax(year, ti)
        # Form 6251 (09 s5): line 1a = Form 1040 line 14 (12e + 12f); line 2a = Schedule A line 7
        # (5e + 6, before the 2026 IRC 68 cut) if itemizing, else line 12e; 12f is not added back.
        line14 = dch["deduction"]
        line2a = l5e if dch["itemize"] else p["std"]
        f6251 = form6251(year, agi, line14, line2a, uses_qdcgt, qw, tax16)
        amt = f6251["amt"]
        l18 = tax16 + amt
        care = min(care_tent, l18)
        # Schedule 8812
        l8 = p["ctc"] * n_ctc + C["odc"] * n_odc
        l10 = ceil_int(max(ZERO, agi - C["ctc_threshold"]) / 1000) * 1000
        l12 = max(ZERO, l8 - l10 * D("0.05"))
        ctc_nr, actc = ZERO, ZERO
        if l12 > 0:
            l13 = max(ZERO, l18 - care)
            ctc_nr = min(l12, l13)
            l16a = l12 - ctc_nr
            l16b = C["actc_per_child"] * n_ctc
            if l16a > 0 and l16b > 0:
                l17 = min(l16a, l16b)
                l20 = rhu(max(ZERO, l1z - C["actc_floor"]) * C["actc_rate"])
                if l16b < C["actc_part2b"] or l20 >= l17:
                    actc = min(l17, l20)
                else:
                    l21 = sch8812_line21(pay, fed_addl, fed_addl_wh)
                    l25 = max(ZERO, l21 - fed_eic)
                    actc = min(l17, max(l20, l25))
        # Form 8960
        nii = l2b + l3b + l7
        l9b = ZERO
        if opts.get("niitStateTaxAllocation", "prorate") == "prorate" and dch["itemize"] and agi > 0 and l5d > 0:
            # 09 s8: allocate the income tax actually deducted (post-SALT-cap, cap spread pro rata over
            # income vs property tax), times NII / AGI; 2026 also the Section 68 Limitation Worksheet.
            allocable = l5a * l5e / l5d * nii / agi
            if p["sec68"] is not None:
                start, rate = p["sec68"]
                pre68 = dch["sa"]["pre68"]
                w8 = min(max(ZERO, agi - start), pre68)          # TI + itemized - threshold, capped
                w9 = w8 * rate
                w10 = rhu(allocable / pre68, 3) if pre68 > 0 else ZERO
                allocable = allocable - w9 * w10
            l9b = max(ZERO, rhu(allocable))
        l12n = max(ZERO, nii - l9b)
        niit = rhu(min(l12n, max(ZERO, agi - C["niit_threshold"])) * C["niit_rate"])
        total = max(ZERO, tax16 + amt - care - ctc_nr) + niit + fed_addl - actc - fed_eic
        sa = dch["sa"]
        f.update({"salt": l5e, "dch": dch, "ti": ti, "tax16": tax16, "amt": amt, "care": care,
                  "ctc_nr": ctc_nr, "actc": actc, "niit": niit, "total": total,
                  "amti": f6251["amti"], "line2a": line2a, "l9b": l9b,
                  "charity": sa["charity"] if dch["itemize"] else dch["nonitem"]})
        return f

    # ---------------- fixed point over state taxes paid and the federal care credit -------
    g_ny = w_ny if w_ny is not None else ZERO
    g_nj = w_nj if w_nj is not None else ZERO
    g_care = care_tent
    for _ in range(60):
        state_inc = g_ny + g_nj + state_contrib
        NY = ny_return(state_inc)
        NJ = nj_return(NY, g_care)
        FED = fed_return(state_inc)
        n_ny = w_ny if w_ny is not None else max(ZERO, NY["tax"])
        n_nj = w_nj if w_nj is not None else max(ZERO, NJ["total"])
        if (n_ny, n_nj, FED["care"]) == (g_ny, g_nj, g_care):
            break
        g_ny, g_nj, g_care = n_ny, n_nj, FED["care"]
    else:
        warnings.append("state-tax / federal fixed point did not converge")

    # ---------------- outputs ----------------
    # spec: Withholding and balances: reported withholding = round(sum of entries); assumed = max(0, tax);
    # balance = tax minus the reported withholding.
    fed_withheld = rhu(w_fed) if w_fed is not None else max(ZERO, FED["total"] - fed_addl_wh)
    ny_withheld = rhu(w_ny) if w_ny is not None else max(ZERO, NY["tax"])
    nj_withheld = rhu(w_nj) if w_nj is not None else max(ZERO, NJ["total"])
    v = {}
    v["fed_wages"] = l1z
    v["fed_agi"] = agi
    v["fed_std_deduction"] = FED["dch"]["std_total"]
    v["fed_salt_deduction"] = FED["salt"]
    v["fed_charity_deduction"] = FED["charity"]
    v["fed_itemized_total"] = FED["dch"]["sa"]["total"]
    v["fed_itemizes"] = FED["dch"]["itemize"]
    v["fed_taxable_income"] = FED["ti"]
    v["fed_regular_tax"] = FED["tax16"]
    v["fed_amt"] = FED["amt"]
    v["fed_care_credit"] = FED["care"]
    v["fed_ctc_nonrefundable"] = FED["ctc_nr"]
    v["fed_actc"] = FED["actc"]
    v["fed_eitc"] = fed_eic
    v["fed_niit"] = FED["niit"]
    v["fed_addl_medicare"] = fed_addl
    v["fed_addl_medicare_withheld"] = fed_addl_wh
    v["fed_total_tax"] = FED["total"]
    v["fed_withheld"] = fed_withheld
    v["fed_balance"] = FED["total"] - fed_withheld - fed_addl_wh
    keys = [("ss", "ss"), ("medicare", "med"), ("ny_sdi", "ny_sdi"), ("ny_pfl", "ny_pfl"),
            ("nj_ui", "nj_ui"), ("nj_tdi", "nj_tdi"), ("nj_fli", "nj_fli")]
    ptotal = ZERO
    for i, suf in enumerate(("_a", "_b")):
        for out, k in keys:
            v[out + suf] = rhu(pay[i][k])
            ptotal += v[out + suf]
    v["payroll_total"] = ptotal
    v["ny_federal_agi"] = NY["fagi"]
    v["ny_source_income"] = NY["src"]
    v["ny_deduction"] = NY["ded"]
    v["ny_itemizes"] = NY["itemizes"]
    v["ny_exemptions"] = NY["exempt"]
    v["ny_taxable_income"] = NY["ti"]
    v["ny_tax_before_credits"] = NY["l38"]
    v["ny_credits"] = NY["credits"]
    v["ny_base_tax"] = NY["base"]
    v["ny_income_pct"] = NY["pct"]
    v["ny_tax"] = NY["tax"]
    v["ny_withheld"] = ny_withheld if has_ny else ZERO
    v["ny_balance"] = (NY["tax"] - ny_withheld) if has_ny else ZERO
    v["nj_gross_income"] = nj_l29
    v["nj_exemptions"] = nj_l13
    v["nj_property_deduction"] = NJ["line41"]
    v["nj_uses_property_deduction"] = NJ["use_deduction"]
    v["nj_taxable_income"] = NJ["line42"]
    v["nj_tax_before_credits"] = NJ["line43"]
    v["nj_coj_credit"] = NJ["line44"]
    v["nj_property_credit"] = NJ["credit56"]
    v["nj_ctc"] = NJ["ctc"]
    v["nj_eitc"] = NJ["eitc"]
    v["nj_care_credit"] = NJ["care"]
    v["nj_total_tax"] = NJ["total"]
    v["nj_withheld"] = nj_withheld
    v["nj_balance"] = NJ["total"] - nj_withheld
    # spec: Outputs (income by state)
    v["fed_wages_a"], v["fed_wages_b"] = fed_wages_sp[0], fed_wages_sp[1]
    v["ny_source_wages_a"], v["ny_source_wages_b"] = ny_src[0], ny_src[1]
    v["nj_wages_a"], v["nj_wages_b"] = nj_wages[0], nj_wages[1]
    v["investment_income"] = rhu(interest + orddiv + stg + ltg)
    v["nj_income_taxed_by_ny"] = NJ["line1"] if has_ny else ZERO
    total_tax = FED["total"] + ptotal + NY["tax"] + NJ["total"]
    gross = rhu(sum(s["salary"] for s in sp) + interest + orddiv + stg + ltg)
    v["total_tax"] = total_tax
    v["gross_income"] = gross
    v["effective_rate"] = rhu(total_tax / gross, 4) if gross > 0 else ZERO
    pretax = sum(s["k401"] + s["health"] + s["hfsa"] + s["hsa"] + s["dcf"] for s in sp)   # spec: Outputs (take_home)
    v["take_home"] = rhu(gross - total_tax - pretax)
    # spec: Outputs: counted HSA after both clamps; per-spouse display keys, total = round(raw sum)
    v["hsa_a"], v["hsa_b"] = rhu(sp[0]["hsa"]), rhu(sp[1]["hsa"])
    v["hsa_total"] = rhu(sp[0]["hsa"] + sp[1]["hsa"])
    # spec: Outputs: counted health FSA after the salary clamp, mirroring the hsa_* keys
    v["health_fsa_a"], v["health_fsa_b"] = rhu(sp[0]["hfsa"]), rhu(sp[1]["hfsa"])
    v["health_fsa_total"] = rhu(sp[0]["hfsa"] + sp[1]["hfsa"])
    if _with_savings:
        inp0 = copy.deepcopy(inp)
        inp0["donations"] = 0
        v["donation_savings"] = compute(inp0, False)["values"]["total_tax"] - total_tax
    else:
        v["donation_savings"] = 0
    out = {}
    for k, x in v.items():
        if isinstance(x, bool):
            out[k] = x
        elif k in ("ny_income_pct", "effective_rate"):
            out[k] = float(rhu(x, 4))
        else:
            out[k] = int(rhu(x))
    detail = {"form2441_part3": part3, "form2441_line3": care_line3, "line1e": line1e,
              "amti": FED["amti"], "f6251_line2a": FED["line2a"], "f8960_line9b": FED["l9b"],
              "it216": NY.get("it216"), "it215": NY.get("it215"), "n_eic_children": n_eic,
              "hsa_counted": [sp[0]["hsa"], sp[1]["hsa"]], "health_fsa_counted": [sp[0]["hfsa"], sp[1]["hfsa"]]}
    return {"values": out, "warnings": warnings, "detail": detail}


def main():
    data = json.load(sys.stdin)
    outs = []
    for x in data:
        r = compute(x)
        outs.append({"values": r["values"], "warnings": r["warnings"]})
    json.dump(outs, sys.stdout, indent=1)
    sys.stdout.write("\n")


if __name__ == "__main__":
    main()
