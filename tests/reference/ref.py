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
from decimal import Decimal, ROUND_HALF_UP, ROUND_CEILING, ROUND_FLOOR, getcontext, localcontext

getcontext().prec = 50
D = Decimal
ZERO = D(0)


def rhu(x, places=0):
    """The one rounding helper: round half up to `places` decimals."""
    x = D(x)
    if x.is_finite() and x.adjusted() + places + 2 > getcontext().prec:    # spec 17.11 case 29: a huge entry
        with localcontext() as ctx:
            ctx.prec = x.adjusted() + places + 2
            return x.quantize(D(1).scaleb(-places), rounding=ROUND_HALF_UP)
    return x.quantize(D(1).scaleb(-places), rounding=ROUND_HALF_UP)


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
        "actc_per_child": D(1700), "actc_part2b": D(5100),   # 01 s3
        "scholarship_credit_max": None,           # 11 s1 "taxable years ending after December 31, 2026"
        "ny_pease_threshold": D(408850),          # 03 s5
        "nonitemizer_charity_max": D(0),          # 05 F2: no 170(p) in 2025
        "charity_floor": D(0),                    # 05 F3: no floor in 2025
        "sec68": None,                            # 01 s5: IRC 68 starts 2026
        "amt_removes_itemized_limitation": False,  # spec 6 "AMT and the itemized limitation"; 25: no limitation in 2025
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
        # spec 17.4: yearly maximum Social Security tax per person = ss_base x 6.2%; research 33 E22 (IW2-25)
        # "For 2025, the amount should not exceed $10,918.20 ($176,100 x 6.2%)"; E7 (I1040-25) "in excess of $10,918.20"
        "ss_max_tax": D("10918.20"),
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
        "ny_provisional": False,                  # spec 14 "P" rule: 2025 forms published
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
        "actc_per_child": D(1700), "actc_part2b": D(5100),   # 01 s3
        "scholarship_credit_max": None,           # 11 s1 "taxable years ending after December 31, 2026"
        "ny_pease_threshold": D(408850),          # 03 s5 (2026 unpublished -> provisional, 05 Amb.6)
        "nonitemizer_charity_max": D(2000),       # 05 F2 (170(p) MFJ)
        "charity_floor": D("0.005"),              # 05 F3 (170(b)(1)(I))
        "sec68": (D(768700), D("0.054")),         # 01 s5 / 05 F4: IRS worksheet 5.4% (SPEC rule 5)
        # spec 6 "AMT and the itemized limitation"; 25 (IRC 56(b)(1)(E) "Section 68 shall not apply"), provisional
        "amt_removes_itemized_limitation": True,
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
        # spec 17.4: research 33 E23 (IW2-26) "For 2026, the amount should not exceed $11,439 ($184,500 x 6.2%)";
        # E13 (P15-26) wage base $184,500; E21 (F8919-26) line 7; E8 (I1040-26D, draft) "in excess of $11,439.00"
        "ss_max_tax": D("11439.00"),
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
        "ny_provisional": True,                   # spec 14 "P" rule, 8A 2026 row
        "nj_ctc": [(D(30000), D(1250)), (D(40000), D(1000)), (D(50000), D(750)), (D(60000), D(500)),
                   (D(80000), D(250))],           # 04 s6 (I-2026 p.44)
    },
    # spec 18.10 (research 34 section 7, source ids Y1 to Y60). Status per row in the spec; "as 2026" = carried over
    # or unchanged by law, listed in PARAMS[2027]["provisionalItems"] when carried over (spec 18.10.10).
    2027: {
        # 18.10.2 Y1 Table 1: joint rate starts 0, 25,600, 104,050, 218,250, 416,650, 529,100, 793,650
        "fed_brackets": [(D(25600), D("0.10")), (D(104050), D("0.12")), (D(218250), D("0.22")),
                         (D(416650), D("0.24")), (D(529100), D("0.32")), (D(793650), D("0.35")),
                         (None, D("0.37"))],
        # 18.10.2 tcw joint, worked out from law (sub = rate x bracket start - bracket base)
        "fed_tcw": [(D(104050), D("0.12"), D("512.00")), (D(218250), D("0.22"), D("10917.00")),
                    (D(416650), D("0.24"), D("15282.00")), (D(529100), D("0.32"), D("48614.00")),
                    (D(793650), D("0.35"), D("64487.00")), (None, D("0.37"), D("80360.00"))],
        "std": D(33200),                          # 18.10.2 Y1 3.15
        "ctc": D(2300),                           # 18.10.1 Y1 3.05
        "actc_per_child": D(1800),                # 18.10.1 Y1 3.05
        "actc_part2b": D(5400),                   # 18.10.1 worked out from law: 3 x 1,800
        "scholarship_credit_max": D(1700),        # 24.1, 11 s1 IRC 25F(b)(1); not indexed
        "ny_pease_threshold": D(408850),          # 18.10.4 itemized.peaseThreshold as 2026 (item 6)
        "nonitemizer_charity_max": D(2000),       # 18.10.2 Y11 sec. 70424
        "charity_floor": D("0.005"),              # 18.10.1 charityFloorRate, Y11 sec. 70425
        "sec68": (D(793650), D("0.054")),         # 18.10.2 itemizedLimitation.threshold joint; rate 0.054 (item 2)
        "amt_removes_itemized_limitation": True,  # 18.10.1 Y47 56(b)(1)(E)
        "salt_cap": D(40804), "salt_threshold": D(510050),   # 18.10.2 Y11 sec. 70120; Y6 line 6b
        "qd_zero_max": D(102100), "qd_15_max": D(633600),    # 18.10.2 Y1 3.03
        "amt_exemption": D(144700), "amt_phase_start": D(1031900), "amt_phase_rate": D("0.50"),   # 18.10.1, 18.10.2 Y1 3.11
        "amt_break": D(252500), "amt_sub": D(5050),          # 18.10.2 Y1 3.11; 2% x 252,500
        "eic_max": L(685, 4573, 7552, 8496), "eic_earned_amt": L(8960, 13450, 18880, 18880),   # 18.10.1 Y1 3.06
        "eic_start": L(18730, 32170, 32170, 32170), "eic_complete": L(27684, 60787, 68029, 72512),   # 18.10.2 Y1 3.06
        "eic_inv_limit": D(12600),                # 18.10.1 Y1 3.06(2)
        "care_rate_kind": 2026,                   # 18.10.1 care basePoints 50, s1 15 points, 18.10.8 s2MaxPoints 15: the 50/35/20 rule
        "dcfsa_limit": D(7500),                   # 18.10.3 limits.dcfsa, Y11 sec. 70404
        "k401_limit": D(25500),                   # 18.10.3 Y3, Y4
        "hsa_self": D(4500), "hsa_family": D(9000),          # 18.10.3 Y5 3.01(1)
        "health_fsa_limit": D(3500),              # 18.10.3 Y1 3.16
        "ss_base": D(192300),                     # 18.10.3 Y10
        "ss_max_tax": D("11922.60"),              # 18.10.3 worked out from law: 192,300 x 6.2%
        "ny_pfl_rate": D("0.00452"), "ny_pfl_max": D("451.81"),   # 18.10.3 Y35, Y36
        "nj_ui_base": D(46400), "nj_tdi_rate": D("0.0024"), "nj_fli_rate": D("0.0024"),   # 18.10.3 Y37
        "nj_tdi_fli_base": D(177100),             # 18.10.3 Y37
        # 18.10.4 schedule joint, Y55 Part B sec. 2, 601(a)(1)(B)(viii); Y20
        "ny_rates": L("0.038", "0.043", "0.0505", "0.053", "0.058", "0.0685", "0.0965", "0.103", "0.109"),
        "ny_bases": L(0, 652, 929, 1146, 8229, 17605, 143107, 417616, 2477616),
        "ny_ws1_rate": D("0.053"),                # 18.10.4 ws1.flatRate joint, Y55 601(d-6)(1)(A)(iv)
        # 18.10.4 wsHigh joint, Y55 601(d-6)(1)(A)(i)
        "ny_ws": [(D(161550), D(323200), D(333), D(808)), (D(323200), D(2155350), D(1141), D(3393)),
                  (D(2155350), D(5000000), D(4534), D(60350)), (D(5000000), D(25000000), D(64884), D(32500))],
        "ny_ws6_rate": D("0.109"),                # 18.10.4 ws6Rate
        "ny_care_credit": False,                  # 18.10.4 it216Allowed as 2026 (606(c-2) resident only)
        "ny_provisional": True,                   # 18.10.8 ny.provisional
        "nj_ctc": [(D(30000), D(1250)), (D(40000), D(1000)), (D(50000), D(750)), (D(60000), D(500)),
                   (D(80000), D(250))],           # 18.10.6 ctcTiers, Y58 C.54A:4-17.1 a.
        # 18.10.10: shown verbatim by the page; neither build's output reads them
        "provisionalItems": [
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
            "New Jersey no-tax income limits, property tax deduction and credit amounts, and who can take the child "
            "tax credit",
            "Penalty-free amounts: the 2027 penalty forms are not published (New York 90% and $300 per tax, New "
            "Jersey 80% and $400)",
            "New York's last 2027 estimated payment date (no date is shown until it is published)",
            "Form W-4 for 2027 is a draft",
            # item 22 reworded (decisions Simple plan 13); item 23 added (spec 20.7)
            "IT-2104-I instructions PDF for 2027 not published; the 2027 form and its web instructions are used",
            "New Jersey withholding tables for 2027 not published; the tables in use since October 1, 2020 are used",
            # item 24 added (spec 21.3.1, New forms 16; research 37 Q1)
            "Form W-4 for 2027, Step 3: the amounts per child and per other dependent and the income limit are from "
            "the draft form",
            # item 25 added (spec 21.3.5, State allowances 6; research 39 H4)
            "Form NJ-W4 wage chart for 2027 not published; the chart on the 1-21 form is used",
        ],
    },
}

# Year-independent figures
COMMON = {
    # 01 s3: CTC / ODC / ACTC
    "odc": D(500), "ctc_threshold": D(400000),
    "actc_floor": D(2500), "actc_rate": D("0.15"),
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
# STATUS[year][status]: every filing-status-dependent amount and rule flag
# (docs/spec.md section 14). The "joint" entries are today's values (the same
# objects as PARAMS / COMMON above), so joint results cannot move. Code never compares the year, and
# compares the status only to choose how many returns to build and whether the pair rule applies.
# ---------------------------------------------------------------------------
STATUSES = ("joint", "single", "hoh", "separate")


def _brackets(starts, rates):
    """(upper "not over", rate) list from rate starts ("over") and rates."""
    out = []
    for i, r in enumerate(rates):
        out.append((D(starts[i + 1]) if i + 1 < len(starts) else None, D(r)))
    return out


def _tcw(rows):
    return [(None if u is None else D(u), D(r), D(s)) for u, r, s in rows]


FED_RATES = ("0.10", "0.12", "0.22", "0.24", "0.32", "0.35", "0.37")
NJ_TABLE_A = [(D(20000), D("0.014"), D(0)), (D(35000), D("0.0175"), D(70)), (D(40000), D("0.035"), D("682.50")),
              (D(75000), D("0.05525"), D("1492.50")), (D(500000), D("0.0637"), D("2126.25")),
              (D(1000000), D("0.0897"), D("15126.25")), (None, D("0.1075"), D("32926.25"))]  # 15 S1 p.63, S13 54A:2-1 b.
NY_THRESH_SINGLE = L(8500, 11700, 13900, 80650, 215400, 1077550, 5000000, 25000000)   # 16 S1 p.40, S8 p.10, S9
NY_THRESH_HOH = L(12800, 17650, 20900, 107650, 269300, 1616450, 5000000, 25000000)    # 16 S1 p.40, S8 p.10, S9
# 16 S1 p.20 (page image) table 1, single: federal AGI "not over" -> credit; no credit over 28,000 (S16 606(b)(2)(A))
NY_HOUSEHOLD_SINGLE = [(D(5000), 75), (D(6000), 60), (D(7000), 50), (D(20000), 45), (D(25000), 40), (D(28000), 20)]
# 16 S1 p.20 table 3, married filing separately, keyed on combined federal AGI; printed values (note 5: rounded)
NY_HOUSEHOLD_SEPARATE = [
    (D(5000), [45, 53, 60, 68, 75, 83, 90], 8),
    (D(6000), [38, 45, 53, 60, 68, 75, 83], 8),
    (D(7000), [33, 40, 48, 55, 63, 70, 78], 8),
    (D(20000), [30, 38, 45, 53, 60, 68, 75], 8),
    (D(22000), [30, 35, 40, 45, 50, 55, 60], 5),
    (D(25000), [25, 30, 35, 40, 45, 50, 55], 5),
    (D(28000), [20, 23, 25, 28, 30, 33, 35], 3),
    (D(32000), [10, 13, 15, 18, 20, 23, 25], 3),
]


def _joint(year):
    p = PARAMS[year]
    return {
        "fed": {"brackets": p["fed_brackets"], "tcw": p["fed_tcw"], "std": p["std"],
                "qd_zero_max": p["qd_zero_max"], "qd_15_max": p["qd_15_max"],
                "salt_cap": p["salt_cap"], "salt_threshold": p["salt_threshold"], "salt_floor": C["salt_floor"],
                "salt_halve": False, "sec68": p["sec68"], "nonitem_max": p["nonitemizer_charity_max"],
                "ctc_threshold": C["ctc_threshold"], "care_allowed": True, "care_step2": (D(150000), D(4000)),
                "care_line19": "spouse", "dcfsa_excl": p["dcfsa_limit"],
                "eic_allowed": True, "eic_start": p["eic_start"], "eic_complete": p["eic_complete"],
                "amt_exemption": p["amt_exemption"], "amt_phase_start": p["amt_phase_start"],
                "amt_phase_rate": p["amt_phase_rate"], "amt_break": p["amt_break"], "amt_sub": p["amt_sub"],
                "amt_addback": None, "amt_removes_limit": p["amt_removes_itemized_limitation"],
                "niit_threshold": C["niit_threshold"], "addl_threshold": C["addl_threshold"]},
        "ny": {"thresholds": NY_THRESH, "rates": p["ny_rates"], "bases": p["ny_bases"], "table": "cumulative",
               "ws1_ti_max": D(161550), "ws1_rate": p["ny_ws1_rate"], "ws": p["ny_ws"], "std": C["ny_std"],
               "pease": p["ny_pease_threshold"], "ws3_line2": D(200000), "hh_table": NY_HOUSEHOLD,
               "hh_max_agi": D(32000), "hh_size_add": 2, "care_allowed": p["ny_care_credit"], "it216_line7": "spouse"},
        "nj": {"schedule": C["nj_schedule"], "table": "cumulative", "threshold": C["nj_filing_threshold"],
               "spouse_exemption": 1, "prop_fraction": D(1), "prop_max": C["nj_prop_max"],
               "prop_credit": C["nj_prop_credit"], "ctc_allowed": True},
    }


# Non-joint amounts by year, then status (spec section 14). Literal data only: the year selects a column.
NONJOINT = {
    2025: {
        # 14 S1 Tables 2-4 (Rev. Proc. 2024-40) rate starts; 14 Table 1
        "starts": {"single": (0, 11925, 48475, 103350, 197300, 250525, 626350),
                   "hoh": (0, 17000, 64850, 103350, 197300, 250500, 626350),
                   "separate": (0, 11925, 48475, 103350, 197300, 250525, 375800)},
        # 14 S4 Tax Computation Worksheet sections A, D, C (2025), 14 Table 2: (not over, rate, subtraction)
        "tcw": {"single": [(103350, "0.22", "5086.00"), (197300, "0.24", "7153.00"), (250525, "0.32", "22937.00"),
                           (626350, "0.35", "30452.75"), (None, "0.37", "42979.75")],
                "hoh": [(103350, "0.22", "6825.00"), (197300, "0.24", "8892.00"), (250500, "0.32", "24676.00"),
                        (626350, "0.35", "32191.00"), (None, "0.37", "44718.00")],
                "separate": [(103350, "0.22", "5086.00"), (197300, "0.24", "7153.00"), (250525, "0.32", "22937.00"),
                             (375800, "0.35", "30452.75"), (None, "0.37", "37968.75")]},
        "std": {"single": 15750, "hoh": 23625, "separate": 15750},           # 14 S2 sec 3.01, Table 3
        "qd6": {"single": 48350, "hoh": 64750, "separate": 48350},           # 14 S1 2.03, Table 4
        "qd13": {"single": 533400, "hoh": 566700, "separate": 300000},       # 14 S1 2.03, Table 4
        "salt_cap": 40000,                                                    # 14 S9, S30 (L1, every status)
        "salt_thr": {"single": 500000, "hoh": 500000, "separate": 250000},   # 14 S9, S30, worked ex. 3
        "sec68_start": None,                                                  # 14 Table 5: no 2025 limitation
        "nonitem_max": 0,                                                     # 14 S3 sec 70424: 170(p) starts 2026
        "dcfsa_excl": {"single": 5000, "hoh": 5000, "separate": 2500},       # 14 S12, S25 129, Table 7
        "eic_start": (10620, 23350, 23350, 23350),                            # 14 S1 2.06, Table 8
        "eic_complete": (19104, 50434, 57310, 61555),                         # 14 S1 2.06, Table 8
        "amt_ex": {"single": 88100, "hoh": 88100, "separate": 68500},        # 14 S1 2.11, S14, Table 9
        "amt_start": 626350,                                                  # 14 S1 2.11, Table 9 (every status)
        "amt_break": {"single": (239100, 4782), "hoh": (239100, 4782), "separate": (119550, 2391)},  # 14 S14, Table 9
        "amt_addback": {"separate": (900350, 68500)},                         # 14 S14 line 4, S28 55(d)(2)
        "ny_ws1_rate": "0.06",                                                # 16 S1 p.43, p.45 (WS7, WS12)
        "ny_rates": ("0.04", "0.045", "0.0525", "0.055", "0.06", "0.0685", "0.0965", "0.103", "0.109"),  # 16 S1 p.40
        "ny_bases": {"single": (0, 340, 484, 600, 4271, 12356, 71413, 449929, 2509929),
                     "hoh": (0, 512, 730, 901, 5672, 15371, 107651, 434163, 2494163)},                    # 16 S1 p.40, S9
        "ny_ws": {"single": [(215400, 1077550, 568, 1831), (1077550, 5000000, 2399, 30172), (5000000, 25000000, 32571, 32500)],
                  "hoh": [(269300, 1616450, 787, 2289), (1616450, 5000000, 3076, 45261), (5000000, 25000000, 48337, 32500)]},
                  # 16 S1 pp.43-46, S12 (d-4), section 2.3 (printed RB / IB)
    },
    2026: {
        # 14 S2 Tables 2-4 (Rev. Proc. 2025-32) rate starts; 14 Table 1
        "starts": {"single": (0, 12400, 50400, 105700, 201775, 256225, 640600),
                   "hoh": (0, 17700, 67450, 105700, 201750, 256200, 640600),
                   "separate": (0, 12400, 50400, 105700, 201775, 256225, 384350)},
        # 14 S8 Tax Computation Worksheet (2026), 14 Table 2
        "tcw": {"single": [(105700, "0.22", "5288.00"), (201775, "0.24", "7402.00"), (256225, "0.32", "23544.00"),
                           (640600, "0.35", "31230.75"), (None, "0.37", "44042.75")],
                "hoh": [(105700, "0.22", "7099.00"), (201750, "0.24", "9213.00"), (256200, "0.32", "25353.00"),
                        (640600, "0.35", "33039.00"), (None, "0.37", "45851.00")],
                "separate": [(105700, "0.22", "5288.00"), (201775, "0.24", "7402.00"), (256225, "0.32", "23544.00"),
                             (384350, "0.35", "31230.75"), (None, "0.37", "38917.75")]},
        "std": {"single": 16100, "hoh": 24150, "separate": 16100},           # 14 S2 sec 4.14, Table 3
        "qd6": {"single": 49450, "hoh": 66200, "separate": 49450},           # 14 S2 4.03, Table 4
        "qd13": {"single": 545500, "hoh": 579600, "separate": 306850},       # 14 S2 4.03, Table 4
        "salt_cap": 40400,                                                    # 14 S10 (draft) [OPEN 15], S30
        "salt_thr": {"single": 505000, "hoh": 505000, "separate": 252500},   # 14 S10 (draft), S30
        "sec68_start": {"single": 640600, "hoh": 640600, "separate": 384350},  # 14 S10 (draft), S3, worked ex. 7
        "nonitem_max": 1000,                                                  # 14 S3 sec 70424, S30 170(p)
        "dcfsa_excl": {"single": 7500, "hoh": 7500, "separate": 3750},       # 14 S13, S25 129, Table 7
        "eic_start": (10860, 23890, 23890, 23890),                            # 14 S2 4.06, Table 8
        "eic_complete": (19540, 51593, 58629, 62974),                         # 14 S2 4.06, Table 8
        "amt_ex": {"single": 90100, "hoh": 90100, "separate": 70100},        # 14 S2 4.10, S15, Table 9
        "amt_start": 500000,                                                  # 14 S2 4.10, Table 9 (every status)
        "amt_break": {"single": (244500, 4890), "hoh": (244500, 4890), "separate": (122250, 2445)},  # 14 S15 (draft), Table 9
        "amt_addback": {"separate": (640200, 70100)},                         # 14 S15 (draft) [OPEN 15], S28, worked ex. 8
        "ny_ws1_rate": "0.059",                                               # 16 S8 p.4, p.6 (WS7, WS12) [OPEN 9]
        "ny_rates": ("0.039", "0.044", "0.0515", "0.054", "0.059", "0.0685", "0.0965", "0.103", "0.109"),  # 16 S8 p.10
        "ny_bases": {"single": (0, 332, 473, 586, 4191, 12141, 71198, 449714, 2509714),
                     "hoh": (0, 499, 712, 879, 5564, 15101, 107381, 433894, 2493894)},                      # 16 S8 p.10, S9
        "ny_ws": {"single": [(215400, 1077550, 567, 2047), (1077550, 5000000, 2614, 30172), (5000000, 25000000, 32786, 32500)],
                  "hoh": [(269300, 1616450, 787, 2559), (1616450, 5000000, 3346, 45260), (5000000, 25000000, 48606, 32500)]},
                  # 16 S8 pp.4-7, S12 (d-5), section 2.3 (printed RB / IB)
    },
    2027: {
        # spec 18.10.2 brackets, Y1 Tables 2 to 4 (rate starts)
        "starts": {"single": (0, 12800, 52025, 109125, 208325, 264550, 661375),
                   "hoh": (0, 18250, 69650, 109100, 208300, 264550, 661350),
                   "separate": (0, 12800, 52025, 109125, 208325, 264550, 396825)},
        # spec 18.10.2 tcw, worked out from law (Y1)
        "tcw": {"single": [(109125, "0.22", "5458.50"), (208325, "0.24", "7641.00"), (264550, "0.32", "24307.00"),
                           (661375, "0.35", "32243.50"), (None, "0.37", "45471.00")],
                "hoh": [(109100, "0.22", "7330.00"), (208300, "0.24", "9512.00"), (264550, "0.32", "26176.00"),
                        (661350, "0.35", "34112.50"), (None, "0.37", "47339.50")],
                "separate": [(109125, "0.22", "5458.50"), (208325, "0.24", "7641.00"), (264550, "0.32", "24307.00"),
                             (396825, "0.35", "32243.50"), (None, "0.37", "40180.00")]},
        "std": {"single": 16600, "hoh": 24925, "separate": 16600},           # 18.10.2 Y1 3.15
        "qd6": {"single": 51050, "hoh": 68350, "separate": 51050},           # 18.10.2 qdcgt zeroMax, Y1 3.03
        "qd13": {"single": 563200, "hoh": 598400, "separate": 316800},       # 18.10.2 qdcgt fifteenMax, Y1 3.03
        "salt_cap": 40804,                                                    # 18.10.2 Y11 sec. 70120 (every status)
        "salt_thr": {"single": 510050, "hoh": 510050, "separate": 255025},   # 18.10.2 Y11 sec. 70120
        "sec68_start": {"single": 661375, "hoh": 661350, "separate": 396825},  # 18.10.2 Y11 sec. 70111, Y1
        "nonitem_max": 1000,                                                  # 18.10.2 Y11 sec. 70424
        "dcfsa_excl": {"single": 7500, "hoh": 7500, "separate": 3750},       # 18.10.2 Y11 sec. 70404
        "eic_start": (11210, 24660, 24660, 24660),                            # 18.10.2 Y1 3.06
        "eic_complete": (20164, 53277, 60519, 65002),                         # 18.10.2 Y1 3.06
        "amt_ex": {"single": 93000, "hoh": 93000, "separate": 72350},        # 18.10.2 Y1 3.11
        "amt_start": 515950,                                                  # 18.10.2 Y1 3.11 (every non-joint status)
        "amt_break": {"single": (252500, 5050), "hoh": (252500, 5050), "separate": (126250, 2525)},  # 18.10.2 Y1 3.11
        "amt_addback": {"separate": (660650, 72350)},                         # 18.10.2 Y1 3.11; cap = status exemption (spec 6)
        "ny_ws1_rate": "0.058",                                               # 18.10.4 Y55 601(d-6)(2)(A)(iv), (3)(A)(iv)
        "ny_rates": ("0.038", "0.043", "0.0505", "0.053", "0.058", "0.0685", "0.0965", "0.103", "0.109"),  # 18.10.4 Y55
        "ny_bases": {"single": (0, 323, 461, 572, 4110, 11926, 70983, 449499, 2509499),
                     "hoh": (0, 486, 695, 859, 5457, 14833, 107113, 433626, 2493626)},                      # 18.10.4 Y55, Y20
        "ny_ws": {"single": [(215400, 1077550, 568, 2261), (1077550, 5000000, 2829, 30172), (5000000, 25000000, 33001, 32500)],
                  "hoh": [(269300, 1616450, 787, 2827), (1616450, 5000000, 3614, 45260), (5000000, 25000000, 48874, 32500)]},
                  # 18.10.4 wsHigh, Y55 601(d-6)(2)(A)(i), (3)(A)(i)
    },
}


def _non_joint(year, status):
    """Single, head of household and married filing separately amounts (spec section 14)."""
    p = PARAMS[year]
    R = NONJOINT[year]
    s, h, m = status == "single", status == "hoh", status == "separate"
    nys = "hoh" if h else "single"       # New York: single and separate share one schedule (16 S1, S3)
    starts, tcw = R["starts"][status], R["tcw"][status]
    std, qd6, qd13 = R["std"][status], R["qd6"][status], R["qd13"][status]
    salt_cap, salt_thr = D(R["salt_cap"]), D(R["salt_thr"][status])
    sec68 = None if R["sec68_start"] is None else (D(R["sec68_start"][status]), D("0.054"))   # 14 Table 5: 5.4%
    dcfsa_excl = D(R["dcfsa_excl"][status])
    eic_start, eic_complete = L(*R["eic_start"]), L(*R["eic_complete"])
    amt_ex, amt_start = D(R["amt_ex"][status]), D(R["amt_start"])
    amt_break, amt_sub = L(*R["amt_break"][status])
    ab = R["amt_addback"].get(status)
    amt_addback = None if ab is None else (D(ab[0]), D(ab[1]))
    ny_ws1_rate, ny_rates, ny_bases = D(R["ny_ws1_rate"]), L(*R["ny_rates"]), L(*R["ny_bases"][nys])
    ny_ws = [tuple(D(x) for x in row) for row in R["ny_ws"][nys]]
    return {
        "fed": {"brackets": _brackets(starts, FED_RATES), "tcw": _tcw(tcw), "std": D(std),
                "qd_zero_max": D(qd6), "qd_15_max": D(qd13),
                "salt_cap": salt_cap, "salt_threshold": salt_thr, "salt_floor": C["salt_floor"],
                "salt_halve": m,                                 # 14 S9, S10 worksheet line 10 (separate: L9 / 2)
                "sec68": sec68,
                # 14 S3 sec 70424, S30 170(p): non-itemizer gift cap 1,000 for every non-joint status (2026 only)
                "nonitem_max": D(R["nonitem_max"]),
                "ctc_threshold": D(200000),                     # 14 S11 line 9, S26, Table 6
                "care_allowed": not m,                          # 14 S12, S25 21(e); research 17 row 10
                "care_step2": (D(75000), D(2000)),              # 14 S3 sec 70405, S13 (draft) [OPEN 15]
                "care_line19": "other" if m else "own",         # 14 S12, S13, S25 129
                "dcfsa_excl": dcfsa_excl,
                "eic_allowed": not m,                           # 14 S27 32(d), research 17 row 10
                "eic_start": eic_start, "eic_complete": eic_complete,
                "amt_exemption": amt_ex, "amt_phase_start": amt_start, "amt_phase_rate": p["amt_phase_rate"],
                "amt_break": amt_break, "amt_sub": amt_sub, "amt_addback": amt_addback,
                "amt_removes_limit": p["amt_removes_itemized_limitation"],   # spec 6, research 25 (every status)
                "niit_threshold": D(125000) if m else D(200000),   # 14 S17, S32 1411(b), Table 10
                "addl_threshold": D(125000) if m else D(200000)},  # 14 S16, S32 3101(b)(2), Table 10
        "ny": {"thresholds": NY_THRESH_HOH if h else NY_THRESH_SINGLE, "rates": ny_rates, "bases": ny_bases,
               "table": "published",                            # 16 S3 (2025 rows), [OPEN 8] for 2026
               "ws1_ti_max": D(269300) if h else D(215400), "ws1_rate": ny_ws1_rate, "ws": ny_ws,
               "std": D(11200) if h else D(8000),               # 16 S1 p.19, S8 p.2
               "pease": D(374800) if h else (D(204400) if m else D(340700)),   # 16 S4 p.18 [OPEN 10]
               "ws3_line2": D(150000) if h else D(100000),      # 16 S4 p.20, S15 615(f)(1)
               "hh_table": NY_HOUSEHOLD if h else (NY_HOUSEHOLD_SEPARATE if m else NY_HOUSEHOLD_SINGLE),
               "hh_max_agi": D(28000) if s else D(32000),       # 16 S1 p.20, S16 606(b)
               "hh_size_add": 1 if h else (2 if m else 0),      # 16 S1 table headings, notes 1 to 4
               "care_allowed": p["ny_care_credit"] and not m,   # 16 S6 (2025 only), S10, S16
               "it216_line7": "own"},                           # 16 S6 form and instructions
        "nj": {"schedule": C["nj_schedule"] if h else NJ_TABLE_A,   # 15 S1 p.63, S13 54A:2-1
               "table": "cumulative" if h else "schedule",          # 15 C1 (all 2,000 rows, both columns)
               "threshold": D(20000) if h else D(10000),            # 15 S13 54A:2-4, S7, test cases 3 to 6
               "spouse_exemption": 0,                               # 15 S1 line 6, S16
               "prop_fraction": D("0.5") if m else D(1),            # 15 S1 p.26, S14 54A:3A-17 d.
               "prop_max": D(7500) if m else D(15000),              # 15 S1 p.28
               "prop_credit": D(25) if m else D(50),                # 15 S1 pp.29, 34, 41, S15 54A:3A-20 b.
               "ctc_allowed": not m},                               # 15 S1 line 65, S9, S11
    }


STATUS = {y: dict([("joint", _joint(y))] + [(s, _non_joint(y, s)) for s in STATUSES[1:]]) for y in PARAMS}

# ---------------------------------------------------------------------------
# Where the household lives (docs/spec.md, "draft" below: sections 8 to 13 and 15 keep their numbers, draft 14.1 to
# 14.6 are spec 14.5 to 14.10, the orchestrator rulings are folded into docs/decisions.md). Literal data keyed by year,
# then status or locality; code never compares the year and compares the home only to choose the returns.
# ---------------------------------------------------------------------------
HOMES = ("NJ", "NY", "NYC", "Yonkers")
NY_HOMES = ("NY", "NYC", "Yonkers")

# draft 14.1: New York resident (IT-201) amounts that are not already in STATUS[year][status]["ny"]
NY_RES = {
    2025: {
        "escc_young": D(1000),            # 18 S6 lines 1-2, S16 606(c-1)(1-a) "aged three or younger"
        "escc_young_max_age": 3,          # 18 S16 (A); IT-213 line 1 "under age 4"
        "escc_older": D(330),             # 18 S6 lines 3-4, S16 (B), S25
        "escc_older_max_age": 16,         # 18 S6 line 3 "at least 4 years old but under age 17"
        "escc_threshold": {"joint": D(110000), "single": D(75000), "hoh": D(75000), "separate": D(55000)},  # 18 S6 line 7, S16 (C)
        "escc_rate": D("0.0165"),         # 18 S6 line 8, S16 (C) "sixteen dollars and fifty cents"
        "eitc_rate": D("0.30"),           # 18 S8, S20 (IT-215 line 11)
        "care_standalone": False,         # 18 S17 606(c)(1) "before January first, two thousand twenty-six"
        "it112r_decimals": 4,             # 18 S13 line 26
    },
    2026: {
        "escc_young": D(1000),            # 18 S6, S16 (A), S25
        "escc_young_max_age": 3,          # 18 S16 (A)
        "escc_older": D(500),             # 18 S16 (B), S25 (Department page, March 10, 2026)
        "escc_older_max_age": 16,         # 18 S16 (B)
        "escc_threshold": {"joint": D(110000), "single": D(75000), "hoh": D(75000), "separate": D(55000)},  # 18 S16 (C), S25
        "escc_rate": D("0.0165"),         # 18 S16 (C)
        "eitc_rate": D("0.30"),           # 18 S8, S20 "thereafter" (P)
        "care_standalone": True,          # 18 S17 (c-2)
        "care_age": 13,                   # 18 S17 (c-2)(1)(B) "under the age of thirteen"
        "care_caps": (D(3000), D(6000), D(7500), D(8500), D(9000)),   # 18 S17 (D)(iii), 1..5+ (P)
        "care_max_pct": D("0.55"), "care_start_agi": D(15000),          # 18 S17 (E) (P)
        "care_phase_per_dollar": D("0.0000025"),                         # 18 S17 (E) "twenty-five hundred thousandths of a percentage point"
        "care_floor_pct": D("0.04"),                                     # 18 S17 (E) "shall not be reduced below four percent"
        "care_high_start": D(750000), "care_high_per_thousand": D(20),   # 18 S17 (3) (P)
        "it112r_decimals": 4,             # 18 S13 line 26 (P, no 2026 form)
    },
    2027: {                               # spec 18.10.4
        "escc_young": D(1000),            # Y55 Part C sec. 2, 606(c-1)(1-a)(B); Y21; Y34
        "escc_young_max_age": 3,
        "escc_older": D(500),
        "escc_older_max_age": 16,
        "escc_threshold": {"joint": D(110000), "single": D(75000), "hoh": D(75000), "separate": D(55000)},  # Y55 (C)
        "escc_rate": D("0.0165"),         # Y55 Part C sec. 2, 606(c-1)(1-a)(C)
        "eitc_rate": D("0.30"),           # Y21 606(d), unchanged by law
        "care_standalone": True,          # 606(c-2) as 2026, Y54 Part A sec. 2
        "care_age": 13,
        "care_caps": (D(3000), D(6000), D(7500), D(8500), D(9000)),
        "care_max_pct": D("0.55"), "care_start_agi": D(15000),
        "care_phase_per_dollar": D("0.0000025"),
        "care_floor_pct": D("0.04"),
        "care_high_start": D(750000), "care_high_per_thousand": D(20),
        "it112r_decimals": 4,             # carried over from 2026 (item 8)
    },
}


def _nyc(provisional):
    """draft 14.5: New York City. 2025 published (19 S1, S2, S3, S4, S5); 2026 = 2025 by statute (19 S10 to S12,
    1304 Table A, 1304-B, 1310), provisional [OPEN 16], except the elimination thresholds (below)."""
    return {
        "provisional": provisional,
        # 19 S1 p.40 rate schedules: (over, base, rate); single and separate share one schedule
        "schedule": {
            "single": [(D(0), D(0), D("0.03078")), (D(12000), D(369), D("0.03762")), (D(25000), D(858), D("0.03819")),
                       (D(50000), D(1813), D("0.03876"))],
            "joint": [(D(0), D(0), D("0.03078")), (D(21600), D(665), D("0.03762")), (D(45000), D(1545), D("0.03819")),
                      (D(90000), D(3264), D("0.03876"))],
            "hoh": [(D(0), D(0), D("0.03078")), (D(14400), D(443), D("0.03762")), (D(30000), D(1030), D("0.03819")),
                    (D(60000), D(2176), D("0.03876"))],
        },
        "table_limit": D(65000),                         # 19 S1 line 47a, S2
        "table_small_bands": (D(0), D(18), D(25), D(50), D(100)),   # 19 S2 implementation note 2
        "table_width": D(50),
        # 19 S1 table 4 (single): federal AGI "not over" -> credit
        "hh_single": [(D(10000), D(15)), (D(12500), D(10))],
        # 19 S1 table 5 (joint, hoh): per person in the household
        "hh_per_person": [(D(15000), D(30)), (D(17500), D(25)), (D(20000), D(15)), (D(22500), D(10))],
        # 19 S1 table 6 (separate): combined federal AGI, household size 1..7, then per person over 7
        "hh_separate": [(D(15000), [15, 30, 45, 60, 75, 90, 105], 15), (D(17500), [13, 25, 38, 50, 63, 75, 88], 13),
                        (D(20000), [8, 15, 23, 30, 38, 45, 53], 8), (D(22500), [5, 10, 15, 20, 25, 30, 35], 5)],
        # 19 S1 line 69, A2b: fixed school tax credit when federal AGI at most 250,000
        "school_fixed": {"joint": D(125), "single": D(63), "hoh": D(63), "separate": D(63)},
        "school_fixed_max_agi": D(250000),
        # 19 S1 line 69a, A2c: (T1, base) by status, rates 0.171% / 0.228%, line 47 at most 500,000
        "school_rr": {"joint": (D(21600), D(37)), "single": (D(12000), D(21)), "hoh": (D(14400), D(25)),
                      "separate": (D(12000), D(21))},
        "school_rr_rates": (D("0.00171"), D("0.00228")), "school_rr_max_ti": D(500000),
        # IT-201-I 2025 line 69a, 26 item A, ruling 13: no credit when income (federal AGI) is more than 500,000
        "school_rr_max_agi": D(500000),
        # 19 S3 rate table, A2d: (line 33 at least, under, start rate, ramp k or None); ramp = start - round4((x - k) x 0.00002)
        "eic_rows": [(None, D(5000), D("0.30"), None), (D(5000), D(7500), D("0.30"), D(4999)),
                     (D(7500), D(15000), D("0.25"), None), (D(15000), D(17500), D("0.25"), D(14999)),
                     (D(17500), D(20000), D("0.20"), None), (D(20000), D(22500), D("0.20"), D(19999)),
                     (D(22500), D(40000), D("0.15"), None), (D(40000), D(42500), D("0.15"), D(39999)),
                     (D(42500), None, D("0.10"), None)],
        "eic_ramp_rate": D("0.00002"),
        # 19 S4 limitation table, A2e: at most 25,000: 0.750; 25 bands of 200 to 30,000: 0.735 - 0.030 k; over 30,000: 0
        "care_full_agi": D(25000), "care_full_pct": D("0.750"), "care_band_width": D(200), "care_bands": 25,
        "care_first_band_pct": D("0.735"), "care_band_step": D("0.030"), "care_max_agi": D(30000),
        "care_young_age": 4,                             # 19 S4 Worksheet 2 "children under 4 years old"
        "elim_inv_limit": D(10000), "elim_width": D(5000),   # 19 S5, S8 (D)
    }


NYC = {2025: _nyc(False), 2026: _nyc(True), 2027: _nyc(True)}   # 2027: spec 18.10.5 as 2026 (items 10 to 15), 18.10.8 flag
# draft 14.5 elimination credit thresholds by number of dependents 1..8+ (19 S5 line 2, S8 (B)); 2026 derived by
# CPI-U (19 A2f, S8 (B)(iii)), rounded half up [OPEN 17], provisional
NYC[2025]["elim"] = {"joint": [36789, 46350, 54545, 61071, 68403, 75204, 91902, 91902],
                     "other": [31503, 36824, 46512, 53711, 59928, 65712, 74565, 88361]}
NYC[2026]["elim"] = {"joint": [37765, 47580, 55992, 62691, 70218, 77199, 94340, 94340],
                     "other": [32339, 37801, 47746, 55136, 61518, 67455, 76543, 90705]}
# spec 18.10.5 elimThresholds 2027: as 2026, carried over (item 14)
NYC[2027]["elim"] = {"joint": [37765, 47580, 55992, 62691, 70218, 77199, 94340, 94340],
                     "other": [32339, 37801, 47746, 55136, 61518, 67455, 76543, 90705]}

# draft 14.4 Yonkers: 19 S1 line 55 n, S20, S22, S23; 2026 from the 2026 withholding publication S21 (P) [OPEN 19]
YONKERS = {
    2025: {"provisional": False, "surcharge": D("0.1675"), "earnings": D("0.005"),
           "exclusion": [(D(10000), D(3000)), (D(20000), D(2000)), (D(30000), D(1000))]},
    2026: {"provisional": True, "surcharge": D("0.1675"), "earnings": D("0.005"),
           "exclusion": [(D(10000), D(3000)), (D(20000), D(2000)), (D(30000), D(1000))]},
    # spec 18.10.5 Y31, Y56, Y57 (final); provisional flag 18.10.8
    2027: {"provisional": True, "surcharge": D("0.1675"), "earnings": D("0.005"),
           "exclusion": [(D(10000), D(3000)), (D(20000), D(2000)), (D(30000), D(1000))]},
}
NJ_NR_DECIMALS = {2025: 4, 2026: 4, 2027: 4}      # draft 14.3: 20 S1, S2 line 41; 2027 spec 18.10.6 (item 17)


def nyc_schedule(year, x, status):
    """New York City rate schedule with the published whole-dollar bases (19 S1 p.40)."""
    rows = NYC[year]["schedule"]["single" if status == "separate" else status]
    for over, base, rate in reversed(rows):
        if x > over or over == 0:
            return base + (x - over) * rate


def nyc_tax(year, ti, status):
    """IT-201 line 47a (19 S1 line 47a, S2): Tax Table emulation under 65,000, else the rounded schedule."""
    P = NYC[year]
    ti = D(ti)
    if ti < P["table_limit"]:
        sb = P["table_small_bands"]
        if ti < sb[-1]:
            lo = max(b for b in sb if b <= ti)
            hi = min(b for b in sb if b > ti)
        else:
            lo = (ti // P["table_width"]) * P["table_width"]
            hi = lo + P["table_width"]
        return rhu(nyc_schedule(year, (lo + hi) / 2, status))
    return rhu(nyc_schedule(year, ti, status))


def nyc_household_credit(year, status, fagi, size):
    """IT-201 line 48 table amount (19 S1 tables 4 to 6, A2a), before the cap at line 47a."""
    P = NYC[year]
    if status == "single":
        for not_over, amt in P["hh_single"]:
            if fagi <= not_over:
                return amt
        return ZERO
    if status == "separate":
        for not_over, vals, inc in P["hh_separate"]:
            if fagi <= not_over:
                return D(vals[size - 1]) if size <= 7 else D(vals[6] + inc * (size - 7))
        return ZERO
    for not_over, per in P["hh_per_person"]:
        if fagi <= not_over:
            return per * size
    return ZERO


def nyc_eic_rate(year, l33):
    P = NYC[year]
    for lo, hi, start, k in P["eic_rows"]:
        if (lo is None or l33 >= lo) and (hi is None or l33 < hi):
            return start if k is None else start - rhu((l33 - k) * P["eic_ramp_rate"], 4)


def nyc_care_pct(year, fagi):
    P = NYC[year]
    if fagi <= P["care_full_agi"]:
        return P["care_full_pct"]
    if fagi > P["care_max_agi"]:
        return ZERO
    k = ceil_int((fagi - P["care_full_agi"]) / P["care_band_width"]) - 1   # over 25,000+200k, not over 25,200+200k
    return P["care_first_band_pct"] - P["care_band_step"] * k


def nyc_elimination(year, status, fagi, n_deps, inv, l54, care, l70):
    """IT-270 (draft 8D.1) [OPEN 18]: gates, threshold by table and dependents, round4 fraction, base after the
    city care and earned income credits."""
    P = NYC[year]
    if n_deps < 1 or inv > P["elim_inv_limit"] or l54 <= 0:
        return ZERO
    thr = D(P["elim"]["joint" if status == "joint" else "other"][min(n_deps, 8) - 1])
    excess = max(ZERO, fagi - thr)
    if excess > P["elim_width"]:
        return ZERO
    frac = rhu((P["elim_width"] - excess) / P["elim_width"], 4)
    base = l54 - care - l70
    return rhu(base * frac) if base > 0 else ZERO


def escc(year, status, fagi, deps):
    """IT-213 (draft 8B.1). Returns (credit, lines)."""
    P = NY_RES[year]
    n_young = sum(1 for d_ in deps if d_["age"] <= P["escc_young_max_age"])
    n_old = sum(1 for d_ in deps if P["escc_young_max_age"] < d_["age"] <= P["escc_older_max_age"])
    l2 = P["escc_young"] * n_young
    l4 = P["escc_older"] * n_old
    l5 = l2 + l4
    l6 = max(ZERO, (D(fagi) // 1000) * 1000)
    l7 = max(ZERO, l6 - P["escc_threshold"][status])
    l8 = rhu(l7 * P["escc_rate"])
    return max(ZERO, l5 - l8), {"l1": n_young, "l3": n_old, "l5": l5, "l6": l6, "l7": l7, "l8": l8}


def ny_care_2026(year, status, l33, deps, childcare, dcfsa, earned):
    """Tax Law 606(c-2) (draft 8B.4). earned = (own,) or (a, b) federal wages. Returns credit."""
    P = NY_RES[year]
    if status == "separate":
        return ZERO
    n = sum(1 for d_ in deps if d_["age"] < P["care_age"])
    if n == 0:
        return ZERO
    e = max(ZERO, childcare - dcfsa)
    capped = min(e, P["care_caps"][min(n, 5) - 1], min(earned))
    capped = max(ZERO, capped)
    p = max(P["care_floor_pct"], P["care_max_pct"] - P["care_phase_per_dollar"] * max(ZERO, l33 - P["care_start_agi"]))
    before = rhu(capped * p)
    red = P["care_high_per_thousand"] * (max(ZERO, l33 - P["care_high_start"]) // 1000)
    return max(ZERO, before - red)


def y203_line6(year, wages_raw):
    """Form Y-203 lines 1 to 6 (draft 8E.2) for one Yonkers worker. Returns (line 3b, line 4, line 6)."""
    P = YONKERS[year]
    l3b = rhu(wages_raw)
    l4 = ZERO
    for at_most, excl in P["exclusion"]:
        if l3b <= at_most:
            l4 = excl
            break
    l5 = max(ZERO, l3b - l4)
    return l3b, l4, rhu(l5 * P["earnings"])


def yonkers_surcharge(year, l46, l63, l64, l65):
    """IT-201 line 55 worksheet (draft 8E.1): lines c, f, g, h, i, k are 0 in scope [OPEN 8]."""
    if l46 <= 0:
        return ZERO
    m = l46 - l63 - l64 - l65
    return rhu(max(ZERO, m) * YONKERS[year]["surcharge"])


def SP(year, status="joint"):
    return STATUS[year][status]


# ---------------------------------------------------------------------------
# Federal tax on ordinary income (01 s1, 14 Tables 1-2)
# ---------------------------------------------------------------------------
def fed_rate_schedule(year, x, status="joint"):
    tax, lower = ZERO, ZERO
    for upper, rate in SP(year, status)["fed"]["brackets"]:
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


def fed_tax(year, ti, keep_cents=False, status="joint"):
    """Tax Table (midpoint rule, whole dollars) below 100,000, Tax Computation Worksheet at/above.
    keep_cents: return the unrounded TCW amount (QDCGT lines 22/24, spec: Federal rules)."""
    ti = D(ti)
    if ti <= 0:
        return ZERO
    if ti < 100000:
        return rhu(fed_rate_schedule(year, fed_table_midpoint(ti), status))
    for upper, rate, sub in SP(year, status)["fed"]["tcw"]:
        if upper is None or ti <= upper:
            return ti * rate - sub if keep_cents else rhu(ti * rate - sub)


def qdcgt(year, ti, qd, ltg, status="joint"):
    """Qualified Dividends and Capital Gain Tax Worksheet (07 s1). ltg = min(Sch D 15, 16)."""
    p = SP(year, status)["fed"]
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
    # only line 25 is rounded half-up. Lines 22 and 24 use the status Tax Table column or TCW section (14 Table 4).
    w[22] = fed_tax(year, w[5], keep_cents=True, status=status)
    w[23] = w[18] + w[21] + w[22]
    w[24] = fed_tax(year, w[1], keep_cents=True, status=status)
    w[25] = rhu(min(w[23], w[24]))
    return w


def amt_2628(year, x, status="joint"):
    p = SP(year, status)["fed"]
    if x <= p["amt_break"]:
        return x * D("0.26")
    return x * D("0.28") - p["amt_sub"]


def form6251(year, agi, line14, line2a, uses_qdcgt, qw, regular_tax, status="joint", line3=ZERO):
    """Form 6251 (07 s4, 14 S14/S15). Senior deduction not modelled (out of scope), so 1a = line 14.
    line3: other adjustments; here only -R, the 2026 itemized limitation taken back out (spec 6, research 25)."""
    p = SP(year, status)["fed"]
    l1b = agi - line14
    l4 = l1b + line2a + line3
    if p["amt_addback"] is not None:
        # spec section 6 (separate only, 14 S14 line 4, S28 55(d)(2)): above the zero point add
        # min(rate x (line 4 - zero point), exemption); line 4 = round half up of the total
        zp, cap = p["amt_addback"]
        if l4 > zp:
            l4 = rhu(l4 + min(p["amt_phase_rate"] * (l4 - zp), cap))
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
        f[18] = rhu(amt_2628(year, f[17], status))
        f[19] = p["qd_zero_max"]               # Part III line 19 = QDCG line 6 of the status (14 S14, S15, Table 4)
        f[20] = qw[5]
        f[21] = max(ZERO, f[19] - f[20])
        f[22] = min(f[12], f[13])
        f[23] = min(f[21], f[22])
        f[24] = f[22] - f[23]
        f[25] = p["qd_15_max"]                 # Part III line 25 = QDCG line 13 of the status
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
        f[39] = rhu(amt_2628(year, f[12], status))
        l7 = min(f[38], f[39])
    else:
        l7 = rhu(amt_2628(year, l6, status))
    l9 = l7
    return {"amti": l4, "exemption": l5, "l6": l6, "l7": l7, "amt": max(ZERO, l9 - regular_tax)}


def salt_limit(year, line5d, magi, status="joint"):
    """Schedule A SALT worksheet (01 s4, 14 S9/S10). Cents kept inside, result rounded once.
    Separate (spec section 6): L9 halved, then min with 5d; 5d at most half the floor is taken as is."""
    p = SP(year, status)["fed"]
    half = D(2) if p["salt_halve"] else D(1)
    if line5d <= p["salt_floor"] / half:
        return rhu(line5d)
    l7 = max(ZERO, magi - p["salt_threshold"]) * C["salt_rate"]
    l9 = max(p["salt_cap"] - l7, p["salt_floor"])
    return rhu(min(l9 / half, line5d))


def schedule_a(year, agi, salt_capped, mortgage, cash, status="joint"):
    """Itemized total after charity floor and IRC 68 (01 s5, 05 F3/F4, 14 S10). Returns dict."""
    p = PARAMS[year]
    if p["charity_floor"] > 0:   # spec: Federal rules: gift line whole dollars first, floor keeps cents
        charity = max(ZERO, rhu(rhu(cash) - agi * p["charity_floor"]))
    else:
        charity = rhu(cash)
    l1 = salt_capped + mortgage + charity
    total = l1
    sec68 = SP(year, status)["fed"]["sec68"]
    if sec68 is not None:
        start, rate = sec68
        l6 = max(ZERO, agi - start)      # line 4 = AGI - (13a+13b), both 0 here
        l7 = min(l1, l6)
        total = rhu(l1 - l7 * rate)
    return {"charity": charity, "pre68": l1, "total": total}


def deduction_choice(year, agi, salt_capped, mortgage, cash, status="joint", mode=None):
    """Larger of itemized and standard (+170(p) in 2026). Tie -> standard.
    mode (separate pair rule, spec section 6): "standard" = both take the standard deduction (and line 12f);
    "itemize" = both itemize, standard deduction 0, Schedule A even when smaller."""
    sp = SP(year, status)["fed"]
    sa = schedule_a(year, agi, salt_capped, mortgage, cash, status)
    nonitem = min(rhu(cash), sp["nonitem_max"])
    std_total = sp["std"] + nonitem
    if mode is None:
        itemize = sa["total"] > std_total
    else:
        itemize = mode == "itemize"
        if itemize:
            nonitem, std_total = ZERO, ZERO
    ded = sa["total"] if itemize else std_total
    return {"sa": sa, "nonitem": nonitem, "std_total": std_total, "itemize": itemize,
            "deduction": ded, "ti": max(ZERO, agi - ded)}


def care_rate(year, agi, status="joint"):
    """Form 2441 line 8 decimal (08 1a formula; 14 implementation note 10 for the non-joint 2026 column)."""
    kind = PARAMS[year]["care_rate_kind"] if year in PARAMS else year
    s1 = min(D(15), ceil_int(max(ZERO, agi - 15000) / 2000))
    if kind == 2025:
        return D("0.35") - D("0.01") * s1
    start, width = SP(year, status)["fed"]["care_step2"]
    s2 = min(D(15), ceil_int(max(ZERO, agi - start) / width))
    return max(D("0.20"), D("0.50") - D("0.01") * s1 - D("0.01") * s2)


def eic_table(year, n_children, amount, status="joint"):
    """EIC Table cell (09 s1b verified rule, 14 implementation note 11 for the single / head of household
    column): $50 bands [at_least, less_than), credit at the band midpoint (first band m = 25; the footnote
    sub-band [lo, completed phaseout) uses its own midpoint), round half up, floored at 0; a band strictly
    containing the earned income amount or the threshold phaseout amount shows the maximum credit.
    At or above the completed phaseout amount: 0."""
    p = PARAMS[year]
    sf = SP(year, status)["fed"]
    k = min(n_children, 3)
    x = D(amount)
    mx, ea, st, cp = p["eic_max"][k], p["eic_earned_amt"][k], sf["eic_start"][k], sf["eic_complete"][k]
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


def eic_amount(year, n_children, earned, agi, inv_income, status="joint"):
    """EIC Worksheet A (09 s1b). Filers assumed 25-64 (spec: Scope and what is not covered)."""
    p = PARAMS[year]
    if not SP(year, status)["fed"]["eic_allowed"]:
        return ZERO
    if inv_income > p["eic_inv_limit"] or earned <= 0:
        return ZERO
    st = SP(year, status)["fed"]["eic_start"][min(n_children, 3)]
    l2 = eic_table(year, n_children, earned, status)
    if agi == earned or agi < st:
        return l2
    return min(l2, eic_table(year, n_children, agi, status))


def sch8812_line21(pay, addl_tax, addl_withheld):
    """Schedule 8812 line 21 via the I8812 Additional Medicare Tax and RRTA Tax Worksheet (spec:
    Federal rules, Schedule 8812 Part II-B): 1 SS withheld (box 4) + 2 Medicare withheld (box 6, incl. Additional Medicare withheld)
    + 3 Form 8959 line 7 (the tax) - 5 Additional Medicare withheld (Form 8959 line 22).
    spec: Federal rules, Schedule 8812 line 21: per-spouse box 4 / box 6 in cents, one whole-dollar rounding of the total."""
    cents = sum((r["ss"] + r.get("box6", r["med"] + r["addl_wh"]) for r in pay), ZERO)
    return rhu(cents + addl_tax - addl_withheld)


def form2441_part3(year, benefits, expenses, earned_a, earned_b, n_persons, forfeited=ZERO, status="joint"):
    """Form 2441 Part III lines 12-31 (09 s10, 14 S12/S13). benefits = W-2 box 10 within the statutory
    limit (already clamped), no grace-period carryover; forfeited = line 14. earned_a / earned_b = lines 18 / 19."""
    f = {12: benefits, 13: ZERO, 14: forfeited}
    f[15] = f[12] + f[13] - f[14]
    f[16] = expenses
    f[17] = min(f[15], f[16])
    f[18], f[19] = earned_a, earned_b
    f[20] = max(ZERO, min(f[17], f[18], f[19]))
    f[21] = SP(year, status)["fed"]["dcfsa_excl"]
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
                    part2_earned=None, status="joint"):
    """Form 2441 Part II lines 3-9 (before the tax limit). Returns (credit, line3, line8).
    earned_a/b = box 1 wages (Part III lines 18/19); part2_earned = Part II lines 4/5, each spouse's
    share of Form 1040 line 1z incl. line 26 (spec: Federal rules, Form 2441 Part II); defaults to earned_a/b."""
    if n_persons <= 0 or not SP(year, status)["fed"]["care_allowed"]:
        return ZERO, ZERO, ZERO
    if benefits > 0:
        line3 = form2441_part3(year, benefits, expenses, earned_a, earned_b, n_persons, forfeited, status)[31]
    else:
        line3 = min(expenses, C["care_cap1"] if n_persons == 1 else C["care_cap2"])
    line4, line5 = part2_earned if part2_earned is not None else (earned_a, earned_b)
    line6 = max(ZERO, min(line3, line4, line5))
    line8 = care_rate(year, agi, status)
    return rhu(line6 * line8), line3, line8


# ---------------------------------------------------------------------------
# New York (03, 16)
# ---------------------------------------------------------------------------
def ny_schedule(year, ti, status="joint"):
    """NY rate schedule with the published whole-dollar bases."""
    p = SP(year, status)["ny"]
    th = p["thresholds"]
    idx = sum(1 for t in th if ti > t)
    if idx == 0:
        return ti * p["rates"][0]
    return p["bases"][idx] + (ti - th[idx - 1]) * p["rates"][idx]


def ny_cumulative(year, ti, status="joint"):
    """Unrounded cumulative bracket tax (used for the joint tax table, 03 s3.3)."""
    p = SP(year, status)["ny"]
    th = p["thresholds"]
    tax, lower = ZERO, ZERO
    for i, rate in enumerate(p["rates"]):
        upper = th[i] if i < len(th) else None
        if upper is None or ti <= upper:
            return tax + (ti - lower) * rate
        tax += (upper - lower) * rate
        lower = upper


def ny_table(year, ti, status="joint"):
    if ti < 13:
        mid = D("6.5")
    elif ti < 25:
        mid = D(19)
    elif ti < 50:
        mid = D("37.5")
    else:
        mid = (ti // 50) * 50 + 25
    if SP(year, status)["ny"]["table"] == "published":
        # 16 S3: single/separate and head of household columns = status schedule with the published bases
        return rhu(ny_schedule(year, mid, status))
    return rhu(ny_cumulative(year, mid, status))


def ny_line38(year, nyagi, ti, status="joint"):
    p = PARAMS[year]
    s = SP(year, status)["ny"]
    if ti <= 0:
        return ZERO
    if nyagi > C["ny_ws6_agi"]:
        return rhu(ti * p["ny_ws6_rate"])                     # WS6 / WS11 / WS16
    if nyagi <= C["ny_agi_ws_limit"]:
        if ti < C["ny_table_limit"]:
            return ny_table(year, ti, status)
        return rhu(ny_schedule(year, ti, status))
    if ti <= s["ws1_ti_max"]:                                  # WS1 / WS7 / WS12
        l3 = ti * s["ws1_rate"]
        if nyagi >= C["ny_ws1_stop"]:
            return rhu(l3)
        l4 = ny_schedule(year, ti, status)
        l5 = l3 - l4
        l7 = rhu((nyagi - C["ny_agi_ws_limit"]) / 50000, 4)
        return rhu(l4 + l5 * l7)
    for thr, upper, rb, ib in s["ws"]:                         # recapture worksheets
        if thr < ti <= upper:
            l3 = ny_schedule(year, ti, status)
            l7 = min(nyagi - thr, D(50000))
            l8 = rhu(l7 / 50000, 4)
            return rhu(l3 + rb + ib * l8)
    raise ValueError("NY taxable income outside worksheet ranges")


def ny_household_credit(fagi, household_size, status="joint", year=None):
    """IT-203 line 39 (09 s3, 16 section 4): table by status; flat amounts for single."""
    s = SP(year or min(PARAMS), status)["ny"]
    if fagi > s["hh_max_agi"]:
        return ZERO
    for row in s["hh_table"]:
        if len(row) == 2:                       # table 1 (single): one amount per band
            if fagi <= row[0]:
                return D(row[1])
            continue
        upper, vals, inc = row
        if fagi <= upper:
            if household_size <= 7:
                return D(vals[household_size - 1])
            return D(vals[6] + inc * (household_size - 7))
    return ZERO


def it216(fagi, nyagi, n_persons, expenses, earned_a, earned_b, benefits):
    """IT-216 (2025) lines 3-14 for a full-year nonresident (09 s2; 16 S6: line 7 = own earned income again
    for single and head of household, so callers pass earned_b = earned_a). Line 14 -> IT-203 line 41."""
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


def it196(year, fagi, nyagi, state_income_tax, property_tax, mortgage, charity, status="joint"):
    """NY itemized deduction, IT-196 (03 s5, 05 NY, 16 section 3). Returns line 49 and parts."""
    s = SP(year, status)["ny"]
    line5 = rhu(state_income_tax)
    line9 = line5 + rhu(property_tax)
    line15 = rhu(mortgage)
    line19 = rhu(charity)
    l1 = line9 + line15 + line19
    pease = s["pease"]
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
            l3 = nyagi - s["ws3_line2"]          # worksheet 3 line 2 by status (16 S4 p.20)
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
# New Jersey (04, 15)
# ---------------------------------------------------------------------------
def nj_schedule(x, status="joint", year=None):
    for upper, rate, sub in SP(year or min(PARAMS), status)["nj"]["schedule"]:
        if upper is None or x <= upper:
            return x * rate - sub


def nj_cumulative(x, status="joint", year=None):
    """Tax by cumulative brackets (rate x slice per bracket). Equals nj_schedule except $70,000-$80,000 of
    Table B, where the printed subtraction 1,154.50 is $0.50 off the cumulative 1,155 (spec: New Jersey resident rules)."""
    tax, lower = ZERO, ZERO
    for upper, rate, _ in SP(year or min(PARAMS), status)["nj"]["schedule"]:
        top = x if upper is None else min(x, upper)
        if top > lower:
            tax += (top - lower) * rate
        if upper is None or x <= upper:
            return tax
        lower = upper


def nj_tax(x, status="joint", year=None):
    x = D(x)
    if x <= 0:
        return ZERO
    if x < 100000:
        mid = (x // 50) * 50 + 25
        if SP(year or min(PARAMS), status)["nj"]["table"] == "schedule":
            # column "1 or 3": Table A at the row midpoint, no correction (15 C1, all 2,000 rows)
            return rhu(nj_schedule(mid, status, year))
        # Tax Table cells follow the cumulative brackets at the row midpoint; verified against every
        # filing-status-2 row of the 2025 and 2026 NJ-1040 Tax Tables (nj_table_2025/2026.json).
        return rhu(nj_cumulative(mid, status, year))
    return rhu(nj_schedule(x, status, year))


def coj_column(line1, line2, line6, box9a, tax=None, status="joint", year=None):
    """Schedule NJ-COJ lines 3, 7, 8, 9 for one column (04 s7a)."""
    line3 = rhu(line1 / line2, 7) if line2 > 0 else ZERO
    line7 = nj_tax(line6, status, year) if tax is None else D(tax)
    line8 = rhu(line7 * line3)
    line9 = min(line8, box9a, line7)
    return {"line3": line3, "line7": line7, "line8": line8, "line9": line9}


def coj_column_multi(scheds, line2, line6, status="joint", year=None):
    """draft 9A: several Schedules NJ-COJ in one Worksheet I column. scheds = [(line 1, box 9a)]; each schedule
    runs today's steps on its own line 1 (box 9a final as given); the credit is min(line 43, sum of the credits)."""
    line7 = nj_tax(line6, status, year)
    parts = []
    for l1, box in scheds:
        l3 = rhu(min(l1, line2) / line2, 7) if line2 > 0 else ZERO
        l8 = rhu(line7 * l3)
        parts.append({"line1": l1, "line3": l3, "line8": l8, "box9a": box, "line9": min(l8, box, line7)})
    return {"line7": line7, "line9": min(line7, sum((x["line9"] for x in parts), ZERO)), "schedules": parts}


def nj_coj_with_property(line1, line29, line39, deduction, box9a, eligible, status="joint", year=None, scheds=None):
    """Schedule NJ-COJ col A/B + Worksheet I. Returns chosen lines. Compare amount = credit amount
    (50; 25 for separate filers sharing a home, 15 S1 Worksheet I line 5). scheds: draft 9A schedule list
    (New York and Yonkers); None = today's single schedule."""
    credit = SP(year or min(PARAMS), status)["nj"]["prop_credit"]
    line1 = min(line1, line29)
    if scheds is not None:
        col = lambda l6: coj_column_multi(scheds, line29, l6, status, year)
    else:
        col = lambda l6: coj_column(line1, line29, l6, box9a, None, status, year)
    colB = col(line39)
    if eligible and deduction > 0:
        colA = col(max(ZERO, line39 - deduction))
        w3a = colA["line7"] - colA["line9"]
        w3b = colB["line7"] - colB["line9"]
        if w3b - w3a >= credit:
            return {"use_deduction": True, "line41": deduction, "line42": max(ZERO, line39 - deduction),
                    "line43": colA["line7"], "line44": colA["line9"], "credit56": ZERO,
                    "colA": colA, "colB": colB, "wsI4": w3b - w3a, "line1": line1}
        return {"use_deduction": False, "line41": ZERO, "line42": line39, "line43": colB["line7"],
                "line44": colB["line9"], "credit56": credit, "colA": colA, "colB": colB,
                "wsI4": w3b - w3a, "line1": line1}
    return {"use_deduction": False, "line41": ZERO, "line42": line39, "line43": colB["line7"],
            "line44": colB["line9"], "credit56": credit if eligible else ZERO,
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


def _is_number(v):
    return isinstance(v, (int, float, D)) and not isinstance(v, bool)


def _is_01(v):
    """Exactly 0 or 1 as a number (true / false are not numbers)."""
    return _is_number(v) and v in (0, 1)


def _fmt_money(x):
    x = D(x)
    return "{:,}".format(int(x)) if x == x.to_integral_value() else "{:,.2f}".format(x)


SPOUSE_TAGS = ("Spouse 1", "Spouse 2")
ZERO_PERSON = {"ws": "none", "yk": False, "salary": ZERO, "k401": ZERO, "health": ZERO, "hfsa": ZERO, "dcf": ZERO, "hsa": ZERO,
               "gift": ZERO, "box1": ZERO, "fica": ZERO, "njw": ZERO,
               "withheld": {"fed": None, "ny": None, "nj": None, "nyc": None, "yonkers": None}}
# spec section 11: household value = returns[0] + returns[1] for every whole-dollar key except these
SEPARATE_SPECIAL = ("gross_income", "total_tax", "take_home", "effective_rate", "donation_savings",
                    "fed_itemizes", "ny_itemizes", "nj_uses_property_deduction", "ny_income_pct", "nj_nr_income_pct")


def _filing_status(inp, warnings):
    """spec section 2 / section 3 check 0: missing (or null) -> joint; unknown -> joint with a warning [OPEN 13]."""
    v = inp.get("filingStatus")
    if v is None:
        return "joint"
    if isinstance(v, str) and v in STATUSES:
        return v
    shown = "true" if v is True else "false" if v is False else str(v)
    warnings.append('Unknown filing status "%s"; married filing jointly used.' % shown)
    return "joint"


def _prepare(inp, year, status, warnings, home="NJ"):
    """spec section 3 checks 1 to 11 (household level), spec section 3 per status. Returns the household:
    two people (the second absent for a one-person status), dependents and investment inputs after clamps."""
    p = PARAMS[year]
    one = status in ("single", "hoh")
    m = lambda v, n: _money(v, n, warnings)

    # ---------------- inputs and wage definitions (spec: Inputs, Wage definitions) ----------------
    raw_sp = list(inp.get("spouses") or [])[:1 if one else 2]   # draft check 0: one-person drops spouses[1]
    while len(raw_sp) < 2:
        raw_sp.append({"workState": "none"})
    dc = inp.get("dcfsa") or {}
    dcfsa_req = m(dc.get("amount"), "dcfsa.amount")
    dcfsa_sp = dc.get("spouse", 0)
    dcfsa_sp = dcfsa_sp if dcfsa_sp in (0, 1) else 0
    if one:
        dcfsa_sp = 0                                 # spec section 2: treated as 0 whatever it holds
    if dcfsa_req > p["dcfsa_limit"]:                 # spec: Validation and clamps check 2 (plan clamp, every status)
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
        # draft section 3 check 5b: a Yonkers job counts only when exactly true and the job is in New York [OPEN 24]
        yk = s.get("workInYonkers") is True
        if yk and ws != "NY":
            warnings.append("%s has a Yonkers job marked but does not work in New York; ignored." % SPOUSE_TAGS[i])
            yk = False
        hsa = m(s.get("hsa"), tag + " hsa")
        age55 = s.get("age55") is True          # spec: Inputs: only exactly true counts
        # spec: Validation and clamps check 3: no payroll HSA without a job (workState none or salary 0)
        if hsa > 0 and (ws == "none" or salary == 0):
            warnings.append("%s HSA through payroll needs a salary; set to 0" % tag)
            hsa = ZERO
        pre.append({"tag": tag, "ws": ws, "salary": salary, "hsa": hsa, "age55": age55, "yk": yk})

    # spec: Validation and clamps check 4: legal-limit clamp (research 12 Table A), run before the salary clamp.
    # k_i = catch-up part (own spouse only), b_i = part counted against the self / shared family limit.
    # One-person statuses (spec section 3): the absent second person has hsa 0, so the family rule reduces to
    # min(c, limit + 1,000 if age55) for the one filer (14 Table 11, S18).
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
        for j in ("fed", "ny", "nj", "nyc", "yonkers"):     # draft section 2: withheld.nyc, withheld.yonkers
            # ruling 6: the new inputs are labelled in words
            label = {"nyc": "New York City withholding", "yonkers": "Yonkers withholding"}.get(j, "withheld." + j)
            withheld[j] = None if wh.get(j) is None else m(wh.get(j), "%s %s" % (tag, label))
        # spec: Wage definitions: payroll HSA h is out of box 1 and SS / Medicare wages (12 Table B), and NOT
        # out of NJ wages (12 s4: NJ does not recognize HSAs; cafeteria salary reductions are NJ wages).
        # spec: Wage definitions: health FSA is treated exactly like health premiums (out of box 1, FICA and NY wages;
        # NJ wages keep it, TB-39(R) example 2; state payroll bases stay gross salary).
        box1 = salary - k401 - health - hfsa - hsa - dcf
        fica = salary - health - hfsa - hsa - dcf
        njw = salary - k401          # section 125 items (health, health FSA, DCFSA, payroll HSA) are NJ wages (04 s1a, 08 1b, 12 s4)
        # 09 s4 / spec: Wage definitions: NJ UI/WF/TDI/FLI and NY PFL use gross salary (401(k), section 125
        # and dependent care reductions all count as wages); NY DBL hits its weekly cap. HSA: 12 s5, s6.
        sp.append({"ws": ws, "yk": pre[i]["yk"], "salary": salary, "k401": k401, "health": health, "hfsa": hfsa, "dcf": dcf, "hsa": hsa,
                   "gift": ZERO, "box1": box1, "fica": fica, "njw": njw, "withheld": withheld})
    dcfsa = dcfsa_req
    # spec: Validation and clamps check 9: one warning, numbers unchanged (draft check 9: one-person wording)
    if sp[0]["hfsa"] + sp[1]["hfsa"] > 0 and sp[0]["hsa"] + sp[1]["hsa"] > 0:
        if one:
            warnings.append("Health FSA and HSA both entered: a general-purpose health FSA normally blocks HSA "
                            "contributions; only a limited-purpose FSA allows both.")
        else:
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
        deps.append({"age": age, "student": bool(dd.get("student")), "claimedBy": dd.get("claimedBy")})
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
    # draft check 16: head of household with no dependents (computed as head of household anyway)
    if status == "hoh" and not (inp.get("dependents") or []):
        warnings.append("Head of household needs a qualifying person, but no dependents are entered; computed as "
                        "head of household anyway.")
    # draft section 3 checks 17, 18, 19 (numbers unchanged). People on a return: joint and one-person: everyone on
    # the household's return; separate: each spouse alone (absent second person of a one-person status already dropped).
    groups = [[0], [1]] if status == "separate" else [[0, 1]]
    entered = lambda i, j: sp[i]["withheld"][j] is not None and sp[i]["withheld"][j] > 0
    if home != "NYC" and any(entered(i, "nyc") for i in (0, 1)):
        warnings.append("New York City tax withheld, but the household does not live in New York City; it is all refunded.")
    if any(any(entered(i, "yonkers") for i in g) and home != "Yonkers" and not any(sp[i]["yk"] for i in g)
           for g in groups):
        warnings.append("Yonkers tax withheld, but nobody on this return owes Yonkers tax; it is all refunded.")
    if home in NY_HOMES and any(any(entered(i, "nj") for i in g) and not any(sp[i]["ws"] == "NJ" for i in g)
                                for g in groups):
        warnings.append("New Jersey tax withheld, but nobody on this return works in New Jersey; it is all refunded.")
    gift_entered = _scholarship_gifts(raw_sp[:1] if one else raw_sp, sp, p["scholarship_credit_max"], warnings)
    return {"sp": sp, "gift_entered": gift_entered, "dcfsa": dcfsa, "dcfsa_sp": dcfsa_sp, "deps": deps, "childcare": childcare,
            "interest": interest, "orddiv": orddiv, "qualdiv": qualdiv, "stg": stg, "ltg": ltg,
            "donations": donations, "proptax": proptax, "mortgage": mortgage}


def _scholarship_gifts(raw_sp, sp, maximum, warnings):
    """spec 24.2: sets each person's counted gift g_i (cents) in sp. True when anyone's cleaned gift is above 0."""
    entered = False
    for i, s in enumerate(raw_sp):
        name = SPOUSE_TAGS[i] + " scholarship gift"
        raw = s.get("scholarshipGift")
        gift = _money(None if raw == "" else raw, name, warnings)       # spec 24.2: missing, null and "" are 0
        if gift <= 0:
            continue
        entered = True
        if maximum is None:                                                                           # SG1
            warnings.append("%s is not counted: the federal scholarship credit starts in 2027." % name)
            continue
        if gift > maximum:                                                                            # SG2
            warnings.append("%s above $%s; only $%s counts for the federal scholarship credit."
                            % (name, _fmt_money(maximum), _fmt_money(maximum)))
            gift = maximum
        sp[i]["gift"] = rhu(gift, 2)
    return entered


class Return:
    """One return (federal, New York nonresident when it exists, New Jersey resident) for the people on it.
    Joint: both spouses; single / hoh: spouses[0] (the second slot is an absent, all-zero person); separate:
    one spouse in its own slot, the other slot all zero (so the other spouse's _a / _b keys are 0)."""

    def __init__(self, year, status, opts, sp, deps, inv, other, warnings, tag=None):
        self.year, self.status, self.opts, self.warnings, self.tag = year, status, opts, warnings, tag
        self.p = PARAMS[year]
        self.S = SP(year, status)
        p = self.p
        self.sp = sp
        self.deps = deps
        self.childcare = inv["childcare"]
        self.interest, self.orddiv, self.qualdiv = inv["interest"], inv["orddiv"], inv["qualdiv"]
        self.stg, self.ltg = inv["stg"], inv["ltg"]
        self.donations, self.proptax, self.mortgage = inv["donations"], inv["proptax"], inv["mortgage"]
        self.nj_proptax = other["nj_proptax"]
        self.gift_entered = other["gift_entered"]               # spec 24.4: household-wide, even when this return has none
        self.gifts = rhu(sum(s["gift"] for s in sp))            # spec 24.3 G_r
        dcfsa, dcfsa_sp = other["dcfsa"], other["dcfsa_sp"]
        self.dcfsa, self.dcfsa_sp = dcfsa, dcfsa_sp
        interest, orddiv, qualdiv, stg, ltg = self.interest, self.orddiv, self.qualdiv, self.stg, self.ltg
        childcare = self.childcare

        # ---------------- Form 2441 Part III (09 s10, 14 S12) -> Form 1040 line 1e ----------------
        n_care = sum(1 for d_ in deps if d_["age"] < 13)
        self.n_care = n_care
        earned = [rhu(s["box1"]) for s in sp]           # W-2 box 1 per spouse (Form 2441 Part III lines 18/19)
        line18, line19 = other["part3_earned"](earned)
        part3 = None
        line1e = ZERO
        forfeited = ZERO
        if dcfsa > 0:
            # spec: Validation and clamps check 11: FSA above qualified expenses is forfeited (Form 2441 line 14)
            forfeited = other["forfeited"](rhu(dcfsa))
            care_exp = other["part3_expenses"]
            part3 = form2441_part3(year, rhu(dcfsa), rhu(care_exp), line18, line19, max(n_care, 1),
                                   forfeited, status)
            line1e = part3[26]
        self.part3, self.line1e, self.forfeited = part3, line1e, forfeited

        # ---------------- Form 1040 income lines ----------------
        # spec: General rounding rules, Wage definitions: line 1z = round(raw joint total); line 26 belongs to the
        # FSA spouse. Per-spouse raw wages feed the form-line totals; their roundings are display only (spec: Outputs).
        fed_raw = [s["box1"] + (line1e if i == dcfsa_sp else ZERO) for i, s in enumerate(sp)]
        l1z = rhu(sp[0]["box1"] + sp[1]["box1"] + line1e)
        self.fed_raw, self.l1z = fed_raw, l1z
        self.fed_wages_sp = [rhu(x) for x in fed_raw]
        l2b = rhu(interest)
        l3a = rhu(qualdiv)
        l3b = rhu(orddiv)
        schd7, schd15 = rhu(stg), rhu(ltg)
        l7 = schd7 + schd15
        agi = l1z + l2b + l3b + l7
        self.l2b, self.l3a, self.l3b, self.schd15, self.l7, self.agi = l2b, l3a, l3b, schd15, l7, agi
        donations = self.donations
        if donations > agi * C["charity_agi_limit"]:
            if tag is None:
                warnings.append("donations above 60% of federal AGI; clamped (carryovers not modelled)")
            else:   # draft check 12: per return, names the spouse
                warnings.append("%s donations above 60%% of federal AGI on the separate return; clamped "
                                "(carryovers not modelled)" % tag)
            donations = agi * C["charity_agi_limit"]
        self.donations = donations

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
        self.pay = pay
        self.state_contrib = sum(r["ny_sdi"] + r["ny_pfl"] + r["nj_ui"] + r["nj_tdi"] + r["nj_fli"] for r in pay)
        med_wages = rhu(sp[0]["fica"] + sp[1]["fica"])
        # Form 8959 line 7 with the status threshold (14 S16, Table 10); withholding 0.9% over 200,000 per employee
        self.fed_addl = rhu(max(ZERO, med_wages - self.S["fed"]["addl_threshold"]) * C["addl_rate"])
        self.fed_addl_wh = rhu(pay[0]["addl_wh"] + pay[1]["addl_wh"])

        # ---------------- EIC (09 s1, 07 s5, 14 Table 8) ----------------
        n_eic = sum(1 for d_ in deps if d_["age"] < 19 or (d_["student"] and d_["age"] < 24))
        self.n_eic = n_eic
        inv_eic = l2b + l3b + max(ZERO, l7)
        self.fed_eic = eic_amount(year, n_eic, l1z, agi, inv_eic, status)   # earned income = Form 1040 line 1z

        # ---------------- Form 2441 Part II tentative credit (08 1a, 09 s10, 14 S12/S13) ----------------
        # spec: Federal rules, Form 2441 Part II: lines 4/5 = each spouse's share of line 1z (box 1 + line 26 if theirs);
        # one-person statuses: line 5 = line 4 (spec section 6)
        part2_earned = other["part2_earned"]((rhu(fed_raw[0]), rhu(fed_raw[1])))
        self.part2_earned = part2_earned
        self.care_tent, self.care_line3, _ = form2441_credit(year, agi, n_care, rhu(childcare), line18, line19,
                                                             rhu(dcfsa), forfeited, part2_earned, status)

        # draft section 1: the home chooses the returns. NY home: an IT-201 always; NJ home: IT-203 when someone
        # works in New York (today).
        self.home = other.get("home", "NJ")
        self.ny_home = self.home in NY_HOMES
        self.has_ny = self.ny_home or any(s["ws"] == "NY" for s in sp)
        # spec: General rounding rules: IT-203 line 1 NY column = round(raw wages, incl. line 26, of the NY workers)
        ny_src_raw = [fed_raw[i] if s["ws"] == "NY" else ZERO for i, s in enumerate(sp)]
        self.ny_col_wages = rhu(ny_src_raw[0] + ny_src_raw[1])
        self.ny_src = [rhu(x) for x in ny_src_raw]           # display only (spec: Outputs)
        if self.ny_home:   # draft section 11: each working person's federal wages (display only)
            self.ny_src = [rhu(fed_raw[i]) if s["ws"] != "none" else ZERO for i, s in enumerate(sp)]
        # draft section 4: Yonkers wages = federal wages of a Yonkers worker at a home other than Yonkers [OPEN 7]
        self.yk_people = [i for i, s in enumerate(sp) if s["ws"] == "NY" and s["yk"]] if self.home != "Yonkers" else []
        self.yk_lines = {i: y203_line6(year, fed_raw[i]) for i in self.yk_people}
        self.yk_wages = [self.yk_lines[i][0] if i in self.yk_lines else ZERO for i in (0, 1)]
        # draft 9B: one NJ-1040NR per NY-home return that has a person working in New Jersey
        self.has_njnr = self.ny_home and any(s["ws"] == "NJ" for s in sp)
        # NJ-COJ line 1 (spec: General rounding rules): min(NY column wages, round(raw NJ wages of the NY workers))
        nj_raw = [s["njw"] if s["ws"] != "none" else ZERO for s in sp]
        self.nj_raw = nj_raw
        self.coj_line1 = min(self.ny_col_wages,
                             rhu(sum((nj_raw[i] for i, s in enumerate(sp) if s["ws"] == "NY"), ZERO)))

        def juris_withheld(j):
            """Raw sum of the entries of the people on this return (cents kept); None when all are blank."""
            vals = [s["withheld"][j] for s in sp]
            if all(v is None for v in vals):
                return None
            return sum((v for v in vals if v is not None), ZERO)

        self.w_ny, self.w_nj, self.w_fed = juris_withheld("ny"), juris_withheld("nj"), juris_withheld("fed")
        self.w_nyc, self.w_yk = juris_withheld("nyc"), juris_withheld("yonkers")

        # ---------------- NJ return pre-loop lines (04, 15) ----------------
        # NJ line 15 = round(raw sum) (spec: General rounding rules); per-spouse keys are display only (spec: Outputs).
        J = self.S["nj"]
        nj_l15 = rhu(nj_raw[0] + nj_raw[1])
        self.nj_wages = [rhu(x) for x in nj_raw]
        nj_l29 = nj_l15 + rhu(interest) + rhu(orddiv) + rhu(stg + ltg)
        self.nj_l29 = nj_l29
        # line 13: own 1,000 + spouse 1,000 (joint only) + 1,500 per dependent + 1,000 per student under 22 (15 S1, S16)
        self.nj_l13 = (1 + J["spouse_exemption"]) * C["nj_personal"] + C["nj_dependent"] * len(deps) + \
            C["nj_college"] * sum(1 for d_ in deps if d_["student"] and d_["age"] < 22)
        self.nj_l39 = max(ZERO, nj_l29 - self.nj_l13)
        self.prop_elig = self.nj_proptax > 0 and nj_l29 > J["threshold"]
        self.prop_ded = min(rhu(self.nj_proptax), J["prop_max"]) if self.prop_elig else ZERO

        # ---------------- Federal pre-loop ----------------
        self.n_ctc = sum(1 for d_ in deps if d_["age"] < 17)
        self.n_odc = len(deps) - self.n_ctc
        self.uses_qdcgt = l3a > 0 or (schd15 > 0 and l7 > 0)
        # New York household credit inputs (16 section 4); separate overrides after both returns exist
        self.hh_income = agi
        self.hh_size = len(deps) + self.S["ny"]["hh_size_add"]

    # ---------------- NY return: IT-203 (NJ home) or IT-201 (NY home) ----------------
    def ny(self, state_inc, mode=None):
        if self.ny_home:
            return self.it201(state_inc, mode)
        r = self.it203(state_inc, mode)
        r["yk"] = self.yonkers_nj_home(r)
        return r

    def _earned_pair(self):
        """Federal wages per person for the New York care credits: joint both, one-person own twice."""
        ea = rhu(self.fed_raw[0])
        eb = rhu(self.fed_raw[1]) if self.S["ny"]["it216_line7"] == "spouse" else ea
        return ea, eb

    def _y203(self, cap):
        """draft 8E.2: return total of Y-203 line 6, then the cap (resident surcharge C) [OPEN 9]."""
        if not self.yk_people:
            return {"sum": ZERO, "cap": None, "tax": ZERO}
        tot = sum((self.yk_lines[i][2] for i in self.yk_people), ZERO)
        return {"sum": tot, "cap": cap, "tax": min(tot, cap)}

    def yonkers_nj_home(self, r):
        """draft 8E.3: resident-basis IT-201 for the Yonkers cap at a NJ home [OPEN 10]; line 41 = 0."""
        if not self.yk_people:
            return self._y203(ZERO)
        year, status = self.year, self.status
        l39 = r["l38"]
        l40 = r.get("l39", ZERO)
        l46 = max(ZERO, l39 - l40)
        l63 = escc(year, status, self.agi, self.deps)[0]
        if NY_RES[year]["care_standalone"]:
            l64 = ny_care_2026(year, status, self.agi, self.deps, rhu(self.childcare), rhu(self.dcfsa),
                               self._earned_pair())
        else:
            l64 = r["it216"]["l14"] if r.get("it216") else ZERO
        l65 = r["it215"]["l16"] if r.get("it215") else ZERO
        y = self._y203(yonkers_surcharge(year, l46, l63, l64, l65))
        y["basis"] = {"l39": l39, "l40": l40, "l46": l46, "l63": l63, "l64": l64, "l65": l65}
        return y

    def coj_schedules(self, ny):
        """draft 9A: None (today's single schedule) unless the return's Yonkers earnings tax is above 0."""
        Y = ny["yk"]["tax"]
        if Y <= 0:
            return None
        T, W_NY, L1 = ny["tax"], self.ny_col_wages, self.coj_line1
        W_Y = rhu(sum((self.fed_raw[i] for i in self.yk_people), ZERO))
        L1Y = min(W_Y, rhu(sum((self.nj_raw[i] for i in self.yk_people), ZERO)))        # [OPEN 11] before exclusion
        TY = rhu(T * L1Y / W_NY) if W_NY != 0 else ZERO
        scheds = [(L1Y, TY + (rhu(Y * L1Y / W_Y) if W_Y != 0 else ZERO))]
        if L1 - L1Y > 0:
            scheds.append((L1 - L1Y, rhu(T * (L1 - L1Y) / W_NY) if W_NY != 0 else ZERO))
        return scheds

    def njnr(self):
        """draft 9B: NJ-1040NR of the return (computed once; it reads no other return)."""
        if getattr(self, "_njnr", None) is not None:
            return self._njnr
        z = {"present": False, "l29a": ZERO, "l29b": ZERO, "l38": ZERO, "l39": ZERO, "l40": ZERO, "l41": None,
             "total": ZERO, "it112r_b": ZERO}
        if self.has_njnr:
            year, status, J = self.year, self.status, self.S["nj"]
            nj_people = [i for i, s in enumerate(self.sp) if s["ws"] == "NJ"]
            A = self.nj_l29
            B = rhu(sum((self.nj_raw[i] for i in nj_people), ZERO))
            l38 = self.nj_l13
            if A <= J["threshold"]:
                l39 = l40 = ZERO
            else:
                l39 = max(ZERO, A - l38)
                l40 = nj_tax(l39, status, year)
            l41 = min(D(1), rhu(B / A, NJ_NR_DECIMALS[year])) if A > 0 else ZERO
            l42 = ZERO if A <= J["threshold"] else rhu(l40 * l41)
            z = {"present": True, "l29a": A, "l29b": B, "l38": l38, "l39": l39, "l40": l40, "l41": l41, "total": l42,
                 # draft 8C line 22 column B: federal wages of the return's New Jersey workers [OPEN 12]
                 "it112r_b": rhu(sum((self.fed_raw[i] for i in nj_people), ZERO))}
        self._njnr = z
        return z

    def it201(self, state_inc, mode=None):
        """draft 8B to 8E: IT-201 with IT-112-R, IT-213, IT-215, IT-216 / 606(c-2), city lines, Yonkers.
        mode None: larger of standard and IT-196; "standard" / "itemize": New York pair rule (separate)."""
        year, status, p, S = self.year, self.status, self.p, self.S["ny"]
        NR, CITY = NY_RES[year], NYC[year]
        agi = self.agi
        l33 = agi
        donations = self.donations
        if p["charity_floor"] > 0 and self.opts.get("ny2026CharityUsesFederalFloor"):
            charity = max(ZERO, rhu(rhu(donations) - agi * p["charity_floor"]))
        else:
            charity = rhu(donations)
        itm = it196(year, agi, l33, state_inc, self.proptax, self.mortgage, charity, status)
        itemizes = itm["line49"] > S["std"] if mode is None else mode == "itemize"
        l34 = itm["line49"] if itemizes else S["std"]
        l35 = max(ZERO, l33 - l34)
        l36 = C["ny_dep_exemption"] * len(self.deps)
        l38 = max(ZERO, l35 - l36)
        l39 = ny_line38(year, l33, l38, status)
        l40 = min(ny_household_credit(self.hh_income, self.hh_size, status, year), l39)
        NJ = self.njnr()
        l41, l30, it112r = ZERO, ZERO, None
        if NJ["present"]:
            a, b = l33, NJ["it112r_b"]
            L47 = max(ZERO, NJ["total"])
            l24 = rhu(L47 * min(D(1), b / NJ["l29b"])) if NJ["l29b"] > 0 else L47     # [OPEN 26]
            l25 = l39 - l40
            l26 = rhu(b / a, NR["it112r_decimals"]) if a > 0 else ZERO                # [OPEN 13], ruling 7
            l27 = rhu(l25 * l26)
            l30 = min(l24, l27)
            l33r = l39 - l40
            l41 = min(l30, l33r)
            it112r = {"l22a": a, "l22b": b, "l24": l24, "l25": l25, "l26": l26, "l27": l27, "l30": l30,
                      "l33": l33r, "l34": l41}
        l43 = l40 + l41
        l44 = max(ZERO, l39 - l43)
        l46 = l44
        l63, escc_lines = escc(year, status, agi, self.deps)
        it216r = None
        if NR["care_standalone"]:
            l64 = ny_care_2026(year, status, l33, self.deps, rhu(self.childcare), rhu(self.dcfsa), self._earned_pair())
        elif S["care_allowed"] and self.n_care > 0:
            ea, eb = self._earned_pair()
            it216r = it216(agi, l33, self.n_care, rhu(self.childcare), ea, eb, rhu(self.dcfsa))
            l64 = it216r["l14"]
        else:
            l64 = ZERO
        l65 = ZERO
        if self.fed_eic > 0:      # draft 8B.2 [OPEN 13]: Worksheet B line 2 = IT-112-R line 30
            l12 = rhu(self.fed_eic * NR["eitc_rate"])
            l65 = max(ZERO, l12 - min(max(ZERO, l39 - l30), l40))
        ny_tax = l46 - l63 - l64 - l65
        # ---- New York City (draft 8D) ----
        city = {k: ZERO for k in ("l47", "l47a", "l48", "l54", "l69", "l69a", "l70", "care", "l70a", "tax")}
        if self.home == "NYC":
            l47 = l38
            l47a = nyc_tax(year, l47, status)
            l48 = min(nyc_household_credit(year, status, self.hh_income, self.hh_size), l47a)
            l54 = max(ZERO, l47a - l48)
            l69 = CITY["school_fixed"][status] if agi <= CITY["school_fixed_max_agi"] else ZERO
            t1, base = CITY["school_rr"][status]
            r1, r2 = CITY["school_rr_rates"]
            if l47 <= CITY["school_rr_max_ti"] and agi <= CITY["school_rr_max_agi"]:
                l69a = rhu(r1 * l47) if l47 <= t1 else rhu(base + r2 * (l47 - t1))
            else:
                l69a = ZERO
            l70 = rhu(self.fed_eic * nyc_eic_rate(year, l33)) if self.fed_eic > 0 else ZERO
            n4 = sum(1 for d_ in self.deps if d_["age"] < CITY["care_young_age"])
            n13 = sum(1 for d_ in self.deps if d_["age"] < 13)
            care = ZERO
            if agi <= CITY["care_max_agi"] and n4 > 0 and l64 > 0:      # [OPEN 15] equal expenses per child
                L4 = rhu(min(D(1), D(n4) / D(n13)), 4)
                care = rhu(l64 * L4 * nyc_care_pct(year, agi))
            # ruling 9, IT-270-I line D (19 S5): Form 1040 line 2b + line 3b + line 7a if more than zero, each as its
            # form line (tax-exempt interest is out of scope)
            inv = self.l2b + self.l3b + max(ZERO, self.l7)
            l70a = nyc_elimination(year, status, agi, len(self.deps), inv, l54, care, l70)
            city = {"l47": l47, "l47a": l47a, "l48": l48, "l54": l54, "l69": l69, "l69a": l69a, "l70": l70,
                    "care": care, "l70a": l70a, "tax": l54 - care - l69 - l69a - l70 - l70a}
        # ---- Yonkers (draft 8E) ----
        surcharge = yonkers_surcharge(year, l46, l63, l64, l65) if self.home == "Yonkers" else ZERO
        yk = self._y203(yonkers_surcharge(year, l46, l63, l64, l65))
        return {"fagi": agi, "src": l33, "ded": l34, "itemizes": itemizes, "exempt": l36, "ti": l38, "l38": l39,
                "credits": l39 - l44, "base": l46, "pct": None, "tax": ny_tax,
                "hh": l40, "res_credit": l41, "inc_by_nj": NJ["it112r_b"] if NJ["present"] else ZERO,
                "escc": l63, "care": l64, "eitc": l65, "it112r": it112r, "it213": escc_lines, "it216": it216r,
                "nyc": city, "surcharge": surcharge, "yk": yk,
                "local": city["tax"] + surcharge + yk["tax"]}

    def it203(self, state_inc, mode=None):
        """mode None: larger of standard and IT-196 (joint rule); "standard" / "itemize": separate pair rule."""
        year, status, p, S = self.year, self.status, self.p, self.S["ny"]
        r = {k: ZERO for k in ("fagi", "src", "ded", "exempt", "ti", "l38", "credits", "base", "tax")}
        r["pct"], r["itemizes"] = ZERO, False
        if not self.has_ny:
            return r
        agi = self.agi
        fed_col = agi
        ny_col = self.ny_col_wages
        r["fagi"], r["src"] = fed_col, ny_col
        # spec section 8 zero return, same condition for every status (draft Review log); a separate return shows
        # the pair choice as ny_itemizes and contributes 0 tax under both cases
        if fed_col <= 0 or ny_col <= 0:
            r["itemizes"] = mode == "itemize"
            return r
        nyagi = fed_col
        donations = self.donations
        if p["charity_floor"] > 0 and self.opts.get("ny2026CharityUsesFederalFloor"):
            charity = max(ZERO, rhu(rhu(donations) - agi * p["charity_floor"]))
        else:
            charity = rhu(donations)
        itm = it196(year, agi, nyagi, state_inc, self.proptax, self.mortgage, charity, status)
        itemizes = itm["line49"] > S["std"] if mode is None else mode == "itemize"
        l33 = itm["line49"] if itemizes else S["std"]
        l34 = max(ZERO, nyagi - l33)
        l35 = C["ny_dep_exemption"] * len(self.deps)
        l37 = max(ZERO, l34 - l35)
        l38 = ny_line38(year, nyagi, l37, status)
        l39 = ny_household_credit(self.hh_income, self.hh_size, status, year)
        l40 = max(ZERO, l38 - l39)
        l41 = ZERO
        r["it216"] = None
        if S["care_allowed"] and self.n_care > 0:
            # spec: New York nonresident rules, IT-216: earned income = IT-203 line 1 share, which includes line 1e
            # (each spouse's own share, round(raw); min() over both is order-independent). One-person: line 7 = own.
            ea = rhu(self.fed_raw[0])
            eb = rhu(self.fed_raw[1]) if S["it216_line7"] == "spouse" else ea
            r["it216"] = it216(agi, nyagi, self.n_care, rhu(self.childcare), ea, eb, rhu(self.dcfsa))
            l41 = r["it216"]["l14"]
        l42 = max(ZERO, l40 - l41)
        r["it215"] = it215(self.fed_eic, l38, l39) if self.fed_eic > 0 else None
        l43 = r["it215"]["l16"] if r["it215"] else ZERO
        l44 = max(ZERO, l42 - l43)
        pct = rhu(ny_col / fed_col, 4) if fed_col > 0 else ZERO
        r.update({"ded": l33, "itemizes": itemizes, "exempt": l35, "ti": l37, "l38": l38, "l39": l39,
                  "credits": l38 - l44, "base": l44, "pct": pct, "tax": rhu(l44 * pct)})
        return r

    # ---------------- NJ return (04, 15): NJ-1040 (NJ home) or NJ-1040NR (NY home, draft 9B) ----------------
    def nj_nr_view(self):
        """The NJ-1040NR in the shape of nj() (draft section 11: property, credits 0; no return: all 0)."""
        z = self.njnr()
        return {"use_deduction": False, "line41": ZERO, "line42": z["l39"], "line43": z["l40"], "line44": ZERO,
                "credit56": ZERO, "ctc": ZERO, "eitc": ZERO, "care": ZERO, "total": z["total"], "line1": ZERO,
                "l50": z["total"], "nr": z}

    def nj(self, ny, fed_care):
        year, status, p, J = self.year, self.status, self.p, self.S["nj"]
        nj_l29, nj_l39, prop_ded, prop_elig = self.nj_l29, self.nj_l39, self.prop_ded, self.prop_elig
        if self.has_ny:
            line1 = self.coj_line1
            res = nj_coj_with_property(line1, nj_l29, nj_l39, prop_ded, ny["tax"], prop_elig, status, year,
                                       self.coj_schedules(ny))
        else:
            if prop_elig:
                a = nj_tax(max(ZERO, nj_l39 - prop_ded), status, year)
                b = nj_tax(nj_l39, status, year)
                use = b - a >= J["prop_credit"]
            else:
                use = False
            l42 = max(ZERO, nj_l39 - prop_ded) if use else nj_l39
            res = {"use_deduction": use, "line41": prop_ded if use else ZERO, "line42": l42,
                   "line43": nj_tax(l42, status, year), "line44": ZERO,
                   "credit56": J["prop_credit"] if (prop_elig and not use) else ZERO, "line1": ZERO}
        if nj_l29 <= J["threshold"]:
            # spec: New Jersey resident rules, no-tax threshold (N.J.S.A. 54A:2-4, research 13, 15 S13): line 29 at or
            # below the status threshold owes no tax, so line 43 = 0 and the COJ credit (capped at line 43) = 0;
            # line 42 stays as computed. Property tax eligibility via prop_elig above.
            res.update({"line43": ZERO, "line44": ZERO})
        l42 = res["line42"]
        l50 = max(ZERO, res["line43"] - res["line44"])
        n_young = sum(1 for d_ in self.deps if d_["age"] <= 5)
        ctc = ZERO
        if J["ctc_allowed"] and l42 <= C["nj_ctc_max_line42"]:
            for upper, amt in p["nj_ctc"]:
                if l42 <= upper:
                    ctc = amt * n_young
                    break
        # spec: New Jersey resident rules: 40% of the federal EIC in every case (the flat amount is only for filers
        # failing the federal age test; filers are assumed 25 to 64). Separate: federal EIC is 0, so 0.
        eitc = rhu(self.fed_eic * C["nj_eitc_rate"])
        care = nj_care_credit(l42, fed_care)
        res.update({"l50": l50, "ctc": ctc, "eitc": eitc, "care": care,
                    "total": l50 - res["credit56"] - eitc - care - ctc})
        return res

    # ---------------- Federal return (01, 05, 07, 14) ----------------
    def fed(self, state_inc, mode=None):
        """mode None: itemize only when strictly greater (joint rule); "standard" / "itemize": separate pair rule."""
        year, status, p, F = self.year, self.status, self.p, self.S["fed"]
        agi, l1z = self.agi, self.l1z
        f = {}
        l5a = rhu(state_inc)
        l5b = rhu(self.proptax)
        l5d = l5a + l5b
        l5e = salt_limit(year, l5d, agi, status)
        dch = deduction_choice(year, agi, l5e, rhu(self.mortgage), self.donations, status, mode)
        ti = dch["ti"]
        if self.uses_qdcgt:
            qw = qdcgt(year, ti, self.l3a, min(self.schd15, self.l7), status)
            tax16 = qw[25]
        else:
            qw = None
            tax16 = fed_tax(year, ti, status=status)
        # Form 6251 (09 s5): line 1a = Form 1040 line 14 (12e + 12f); line 2a = Schedule A line 7
        # (5e + 6, before the 2026 IRC 68 cut) if itemizing, else line 12e; 12f is not added back.
        line14 = dch["deduction"]
        line2a = l5e if dch["itemize"] else F["std"]
        # spec 6 "AMT and the itemized limitation" (research 25): an itemizer's line 3 = -R, R = Schedule A total
        # before the limitation minus line 18. Warn when the form without it (line 3 = 0) would owe AMT.
        R = ZERO
        if F["amt_removes_limit"] and dch["itemize"]:
            R = max(ZERO, dch["sa"]["pre68"] - dch["sa"]["total"])
        f6251 = form6251(year, agi, line14, line2a, self.uses_qdcgt, qw, tax16, status, -R)
        amt = f6251["amt"]
        warn_r = None
        if R > 0 and form6251(year, agi, line14, line2a, self.uses_qdcgt, qw, tax16, status)["amt"] > 0:
            warn_r = R
        l18 = tax16 + amt
        care = min(self.care_tent, l18)
        # Schedule 8812 (line 9 by status, 14 S11, Table 6)
        n_ctc, n_odc = self.n_ctc, self.n_odc
        l8 = p["ctc"] * n_ctc + C["odc"] * n_odc
        l10 = ceil_int(max(ZERO, agi - F["ctc_threshold"]) / 1000) * 1000
        l12 = max(ZERO, l8 - l10 * D("0.05"))
        ctc_nr, actc = ZERO, ZERO
        if l12 > 0:
            l13 = max(ZERO, l18 - care)
            ctc_nr = min(l12, l13)
            l16a = l12 - ctc_nr
            l16b = p["actc_per_child"] * n_ctc
            if l16a > 0 and l16b > 0:
                l17 = min(l16a, l16b)
                l20 = rhu(max(ZERO, l1z - C["actc_floor"]) * C["actc_rate"])
                if l16b < p["actc_part2b"] or l20 >= l17:
                    actc = min(l17, l20)
                else:
                    l21 = sch8812_line21(self.pay, self.fed_addl, self.fed_addl_wh)
                    l25 = max(ZERO, l21 - self.fed_eic)
                    actc = min(l17, max(l20, l25))
        # spec 24.3: scholarship credit (11 s1, 1.25F-2(d)), taken after the care and child credits
        scholarship = min(self.gifts, max(ZERO, l18 - care - ctc_nr))
        # Form 8960 (threshold by status, 14 S17, Table 10)
        nii = self.l2b + self.l3b + self.l7
        l9b = ZERO
        if self.opts.get("niitStateTaxAllocation", "prorate") == "prorate" and dch["itemize"] and agi > 0 and l5d > 0:
            # 09 s8: allocate the income tax actually deducted (post-SALT-cap, cap spread pro rata over
            # income vs property tax), times NII / AGI; 2026 also the Section 68 Limitation Worksheet.
            allocable = l5a * l5e / l5d * nii / agi
            if F["sec68"] is not None:
                start, rate = F["sec68"]
                pre68 = dch["sa"]["pre68"]
                w8 = min(max(ZERO, agi - start), pre68)          # TI + itemized - threshold, capped
                w9 = w8 * rate
                w10 = rhu(allocable / pre68, 3) if pre68 > 0 else ZERO
                allocable = allocable - w9 * w10
            l9b = max(ZERO, rhu(allocable))
        l12n = max(ZERO, nii - l9b)
        niit = rhu(min(l12n, max(ZERO, agi - F["niit_threshold"])) * C["niit_rate"])
        total = max(ZERO, tax16 + amt - care - ctc_nr - scholarship) + niit + self.fed_addl - actc - self.fed_eic
        sa = dch["sa"]
        f.update({"salt": l5e, "dch": dch, "ti": ti, "tax16": tax16, "amt": amt, "care": care,
                  "ctc_nr": ctc_nr, "scholarship": scholarship, "actc": actc, "niit": niit, "total": total,
                  "amti": f6251["amti"], "line2a": line2a, "line3": -R, "amt_limit_warn": warn_r, "l9b": l9b,
                  "charity": sa["charity"] if dch["itemize"] else dch["nonitem"]})
        return f

    def guesses(self, NY, NJ):
        """draft section 6: per jurisdiction, the entries of the people on the return, or the computed tax
        floored at 0 when all are blank [OPEN 23]. Order: New York, New Jersey, New York City, Yonkers."""
        n_ny = self.w_ny if self.w_ny is not None else max(ZERO, NY["tax"])
        n_nj = self.w_nj if self.w_nj is not None else max(ZERO, NJ["total"])
        n_nyc = self.w_nyc if self.w_nyc is not None else max(ZERO, NY.get("nyc", {}).get("tax", ZERO))
        n_yk = self.w_yk if self.w_yk is not None else max(ZERO, NY.get("surcharge", ZERO) + NY["yk"]["tax"])
        return n_ny, n_nj, n_nyc, n_yk

    def first_guesses(self):
        return tuple(ZERO if w is None else w for w in (self.w_ny, self.w_nj, self.w_nyc, self.w_yk))

    # ---------------- outputs ----------------
    def values(self, NY, NJ, FED):
        sp, pay, has_ny = self.sp, self.pay, self.has_ny
        interest, orddiv, stg, ltg = self.interest, self.orddiv, self.stg, self.ltg
        fed_addl, fed_addl_wh, fed_eic = self.fed_addl, self.fed_addl_wh, self.fed_eic
        w_fed, w_ny, w_nj = self.w_fed, self.w_ny, self.w_nj
        fed_wages_sp, ny_src, nj_wages = self.fed_wages_sp, self.ny_src, self.nj_wages
        # spec: Withholding and balances: reported withholding = round(sum of entries); assumed = max(0, tax);
        # balance = tax minus the reported withholding.
        fed_withheld = rhu(w_fed) if w_fed is not None else max(ZERO, FED["total"] - fed_addl_wh)
        ny_withheld = rhu(w_ny) if w_ny is not None else max(ZERO, NY["tax"])
        nj_withheld = rhu(w_nj) if w_nj is not None else max(ZERO, NJ["total"])
        v = {}
        v["fed_wages"] = self.l1z
        v["fed_agi"] = self.agi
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
        if self.gift_entered:
            v["fed_scholarship_credit"] = FED["scholarship"]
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
        v["nj_gross_income"] = self.nj_l29
        v["nj_exemptions"] = self.nj_l13
        if self.ny_home:    # draft section 11: NJ-1040NR lines 29A and 30, 0 without one
            v["nj_gross_income"] = NJ["nr"]["l29a"]
            v["nj_exemptions"] = NJ["nr"]["l38"]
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
        # ---------------- draft section 11 new keys ----------------
        z = not self.ny_home
        v["ny_household_credit"] = ZERO if z else NY["hh"]
        v["ny_resident_credit"] = ZERO if z else NY["res_credit"]
        v["ny_income_taxed_by_nj"] = ZERO if z else NY["inc_by_nj"]
        v["ny_escc"] = ZERO if z else NY["escc"]
        v["ny_care_credit"] = ZERO if z else NY["care"]
        v["ny_eitc"] = ZERO if z else NY["eitc"]
        nr = NJ.get("nr")
        v["nj_nr_source_income"] = nr["l29b"] if nr else ZERO
        v["nj_nr_income_pct"] = nr["l41"] if nr and nr["present"] else None
        city = NY.get("nyc") or {}
        v["nyc_taxable_income"] = city.get("l47", ZERO)
        v["nyc_tax_before_credits"] = city.get("l47a", ZERO)
        v["nyc_household_credit"] = city.get("l48", ZERO)
        v["nyc_base_tax"] = city.get("l54", ZERO)
        v["nyc_school_credit"] = city.get("l69", ZERO) + city.get("l69a", ZERO)
        v["nyc_eitc"] = city.get("l70", ZERO)
        v["nyc_care_credit"] = city.get("care", ZERO)
        v["nyc_elimination_credit"] = city.get("l70a", ZERO)
        nyc_tax_ = city.get("tax", ZERO)
        v["nyc_tax"] = nyc_tax_
        nyc_withheld = rhu(self.w_nyc) if self.w_nyc is not None else max(ZERO, nyc_tax_)
        v["nyc_withheld"] = nyc_withheld
        v["nyc_balance"] = nyc_tax_ - nyc_withheld
        surcharge = NY.get("surcharge", ZERO)
        yk_earn = NY["yk"]["tax"] if NY.get("yk") else ZERO
        yk_tax = surcharge + yk_earn
        v["yonkers_surcharge"] = surcharge
        v["yonkers_wages_a"], v["yonkers_wages_b"] = self.yk_wages[0], self.yk_wages[1]
        v["yonkers_earnings_tax"] = yk_earn
        v["yonkers_tax"] = yk_tax
        yk_withheld = rhu(self.w_yk) if self.w_yk is not None else max(ZERO, yk_tax)
        v["yonkers_withheld"] = yk_withheld
        v["yonkers_balance"] = yk_tax - yk_withheld
        total_tax = FED["total"] + ptotal + NY["tax"] + NJ["total"] + nyc_tax_ + yk_tax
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
        v["donation_savings"] = 0
        return v

    def detail(self, NY, FED):
        return {"form2441_part3": self.part3, "form2441_line3": self.care_line3, "line1e": self.line1e,
                "amti": FED["amti"], "f6251_line2a": FED["line2a"], "f6251_line3": FED["line3"],
                "f8960_line9b": FED["l9b"],
                "it216": NY.get("it216"), "it215": NY.get("it215"), "n_eic_children": self.n_eic,
                "hsa_counted": [self.sp[0]["hsa"], self.sp[1]["hsa"]],
                "health_fsa_counted": [self.sp[0]["hfsa"], self.sp[1]["hfsa"]],
                "it201": {k: NY.get(k) for k in ("src", "ded", "ti", "l38", "hh", "res_credit", "base", "escc", "care",
                                                 "eitc", "it213")} if self.ny_home else None,
                "it112r": NY.get("it112r"), "nyc": NY.get("nyc"), "yonkers": {"surcharge": NY.get("surcharge"),
                                                                              "y203": NY.get("yk")},
                "nj1040nr": self.njnr() if self.ny_home else None,
                "nj_coj_schedules": None if self.ny_home or not NY.get("yk") or self.coj_schedules(NY) is None else
                [{"line1": l1, "box9a": b} for l1, b in self.coj_schedules(NY)]}


def _out(v):
    out = {}
    for k, x in v.items():
        if isinstance(x, bool) or x is None:
            out[k] = x
        elif k in ("ny_income_pct", "effective_rate", "nj_nr_income_pct"):
            out[k] = float(rhu(x, 4))
        else:
            out[k] = int(rhu(x))
    return out


# ---------------- federal and state loop: research 27 rule text L1 to L8 (draft ruling 12) ----------------
ITERATION_LIMIT = 100          # L7; compute(..., pass_limit=n) overrides it (tests only)
NOT_CONVERGED = "state-tax / federal fixed point did not converge"


def _carry_key(c):
    """L4: carried values compared element by element in cents."""
    return tuple(rhu(x, 2) for x in c)


def _run_loop(c0, one_pass, limit):
    """L2 to L4 and L7. one_pass(c(k-1)) -> (pass result, c(k)). Returns (passes, j, k): passes[i] is
    (result, c(i+1)); the cycle is passes j+1..k (list indices j..k-1); j is None when the limit stopped it."""
    seen = {_carry_key(c0): 0}
    passes = []
    c = c0
    for k in range(1, limit + 1):
        res, c = one_pass(c)
        passes.append((res, c))
        key = _carry_key(c)
        if key in seen:
            return passes, seen[key], k
        seen[key] = k
    return passes, None, limit


def _within_a_dollar(cycle):
    """L5: for every carried element, largest minus smallest over the passes of the cycle is at most 1.00."""
    cs = [c for _, c in cycle]
    return all(max(col) - min(col) <= 1 for col in zip(*cs))


def _pick(cands, score):
    """L5 / L6 order: lowest household total_tax, then lowest sum of fed_total_tax, then the caller's order (the
    candidates are listed in it: combination, then pass). score(result) -> (total_tax, fed sum) as output values."""
    return min(range(len(cands)), key=lambda i: score(cands[i]) + (i,))


def _amt_limit_warning(FED, warnings):
    """spec 6 "AMT and the itemized limitation": once per return, on the final pass only."""
    if FED["amt_limit_warn"] is not None:
        warnings.append("AMT left out the itemized deduction limitation of $%s, as the law says; the IRS draft 2026 "
                        "Form 6251 has no line for this and would give a higher tax." % _fmt_money(rhu(FED["amt_limit_warn"])))


def _yonkers_cap_warning(NY, warnings):
    """draft 8E.2: once per return, final pass only."""
    y = NY.get("yk") or {}
    if y.get("cap") is not None and y["sum"] > y["cap"]:
        warnings.append("Yonkers earnings tax reduced to $%s, the most a Yonkers resident would pay."
                        % _fmt_money(rhu(y["tax"])))


def _compute_one(year, status, opts, H, warnings, home="NJ", limit=None):
    """Joint (today's flow, unchanged) and one-person statuses: one return."""
    inv = {k: H[k] for k in ("childcare", "interest", "orddiv", "qualdiv", "stg", "ltg", "donations", "proptax",
                             "mortgage")}
    n_care = sum(1 for d_ in H["deps"] if d_["age"] < 13)
    care_exp = H["childcare"] if n_care > 0 else ZERO    # qualified expenses need a qualifying person
    one = status != "joint"

    def forfeited(benefits):
        f = max(ZERO, benefits - rhu(care_exp))
        if f > 0:
            warnings.append("Dependent care FSA above your childcare costs is treated as forfeited")
        return f

    other = {"nj_proptax": H["proptax"], "dcfsa": H["dcfsa"], "dcfsa_sp": H["dcfsa_sp"], "home": home,
             "gift_entered": H["gift_entered"],
             "forfeited": forfeited, "part3_expenses": care_exp,
             # Form 2441 Part III lines 18/19: joint = each spouse's box 1; one-person = the filer's own twice
             "part3_earned": (lambda e: (e[0], e[0])) if one else (lambda e: (e[0], e[1])),
             "part2_earned": (lambda e: (e[0], e[0])) if one else (lambda e: e)}
    R = Return(year, status, opts, H["sp"], H["deps"], inv, other, warnings)

    # ---------------- federal and state loop (research 27 rule text L1 to L8) -------
    limit = ITERATION_LIMIT if limit is None else limit

    def one_pass(c):
        # L3 (a): state and local returns read c(k-1): line 5a for IT-196 = the four tax-paid values + payroll
        # contributions (NY + NJ + NYC + Yonkers, draft section 6); the NJ care credit reads c(k-1)'s care credit
        NY = R.ny(c[0] + c[1] + c[2] + c[3] + R.state_contrib)
        NJ = R.nj_nr_view() if R.ny_home else R.nj(NY, c[4])
        n = R.guesses(NY, NJ)                                           # (b) tax paid of c(k)
        FED = R.fed(n[0] + n[1] + n[2] + n[3] + R.state_contrib)        # (c) federal reads c(k)
        return (NY, NJ, FED), n + (FED["care"],)                        # (d) care credit of c(k)

    c0 = R.first_guesses() + (ZERO,)                                    # L2
    passes, j, k = _run_loop(c0, one_pass, limit)

    def score(p):
        v = R.values(*p[0])
        return (rhu(v["total_tax"]), rhu(v["fed_total_tax"]))

    if j is None:                                                       # L7
        rep = k - 1
        warnings.append(NOT_CONVERGED)
    else:
        cycle = passes[j:k]
        rep = j + _pick(cycle, score)                                   # L5 (a settled loop has one pass)
        if not _within_a_dollar(cycle):                                 # L6, one return
            warnings.append(NOT_CONVERGED)
    NY, NJ, FED = passes[rep][0]
    _amt_limit_warning(FED, warnings)
    _yonkers_cap_warning(NY, warnings)
    v = R.values(NY, NJ, FED)
    d = R.detail(NY, FED)
    # detail only (L8: not part of the contract): carried values per pass, cycle j..k, reported pass number
    d["iterations"] = len(passes)
    d["loop"] = {"carried": [c0] + [c for _, c in passes], "cycle": (j, k), "reported": rep + 1,
                 "totals": [score(p) for p in passes] if j is None or k - j > 1 else None}
    return v, d, R


def _separate_households(inp, year, H, warnings):
    """spec section 3 checks 11 (household), 13, 14, 15, Allocation and default claimants for separate."""
    sp, deps = H["sp"], H["deps"]
    # check 11 at household level: household childcare, 0 when no dependent under 13 in the household
    n_care_hh = sum(1 for d_ in deps if d_["age"] < 13)
    hh_care_exp = H["childcare"] if n_care_hh > 0 else ZERO
    forfeited = ZERO
    if H["dcfsa"] > 0:
        forfeited = max(ZERO, rhu(H["dcfsa"]) - rhu(hh_care_exp))
        if forfeited > 0:
            warnings.append("Dependent care FSA above your childcare costs is treated as forfeited")
    # check 13: allocation shares (check 1 does not apply)
    alloc = inp.get("allocation")
    alloc = alloc if isinstance(alloc, dict) else {}
    shares = {}
    for key in ("investmentShareA", "propertyTaxShareA", "mortgageShareA", "donationShareA"):
        v = alloc.get(key)
        if not _is_number(v):
            shares[key] = D("0.5")
            continue
        x = D(str(v))
        if x < 0 or x > 1:
            x = ZERO if x < 0 else D(1)
            warnings.append("allocation.%s must be between 0 and 1; set to %s." % (key, x))
        shares[key] = x
    # check 15: childcareSpouse present but invalid -> default (decided below), no warning
    ccs = alloc.get("childcareSpouse")
    ccs = int(ccs) if _is_01(ccs) else None

    # Allocation: each spouse's share rounded half-up to the cent on its own [OPEN 12]
    def split(x, s):
        return [rhu(x * s, 2), rhu(x * (1 - s), 2)]

    si = shares["investmentShareA"]
    inv = {k: split(H[k], si) for k in ("interest", "orddiv", "qualdiv", "stg", "ltg")}
    inv["proptax"] = split(H["proptax"], shares["propertyTaxShareA"])
    inv["mortgage"] = split(H["mortgage"], shares["mortgageShareA"])
    inv["donations"] = split(H["donations"], shares["donationShareA"])

    # default claimant: higher preliminary AGI = round(raw box 1 after clamps + raw allocated investment income);
    # equal -> Spouse 1 [OPEN 2]
    prelim = [rhu(sp[i]["box1"] + inv["interest"][i] + inv["orddiv"][i] + inv["stg"][i] + inv["ltg"][i])
              for i in (0, 1)]
    default_claimant = 1 if prelim[1] > prelim[0] else 0
    claim = []
    for i, d_ in enumerate(deps):
        c = d_["claimedBy"]
        if _is_01(c):
            claim.append(int(c))
        else:
            if c is not None:      # check 14: present but not 0 or 1
                warnings.append("Dependent %d has no valid claimant; claimed by %s." % (i + 1, SPOUSE_TAGS[default_claimant]))
            claim.append(default_claimant)
    deps_by = [[d_ for i, d_ in enumerate(deps) if claim[i] == r] for r in (0, 1)]
    # default childcare return: the spouse claiming more dependents under 13; equal -> dcfsa.spouse [OPEN 11]
    if ccs is None:
        n13 = [sum(1 for d_ in deps_by[r] if d_["age"] < 13) for r in (0, 1)]
        ccs = 0 if n13[0] > n13[1] else 1 if n13[1] > n13[0] else H["dcfsa_sp"]
    return {"shares": shares, "inv": inv, "deps_by": deps_by, "claim": claim, "ccs": ccs, "forfeited": forfeited,
            "prelim": prelim}


def _compute_separate(year, opts, H, inp, warnings, home="NJ", limit=None):
    """Married filing separately: two returns in one loop (spec sections 1, 6, 8, 9, 11)."""
    A = _separate_households(inp, year, H, warnings)
    sp, dcfsa_sp, ccs = H["sp"], H["dcfsa_sp"], A["ccs"]
    rets = []
    for r in (0, 1):
        view = [sp[0] if r == 0 else ZERO_PERSON, sp[1] if r == 1 else ZERO_PERSON]
        deps_r = A["deps_by"][r]
        n_care_r = sum(1 for d_ in deps_r if d_["age"] < 13)
        on_fsa = r == dcfsa_sp
        # Form 2441 Part III (spec section 6): only on the FSA spouse's return; line 16 = household childcare when
        # this return holds the childcare and claims a child under 13, else 0; line 18 own box 1, line 19 other's
        expenses = H["childcare"] if (r == ccs and n_care_r >= 1) else ZERO
        inv = {k: A["inv"][k][r] for k in ("interest", "orddiv", "qualdiv", "stg", "ltg", "proptax", "mortgage",
                                            "donations")}
        inv["childcare"] = H["childcare"] if r == ccs else ZERO
        fz = A["forfeited"]
        other = {"gift_entered": H["gift_entered"],
                 "nj_proptax": H["proptax"] / 2, "home": home,   # 15 S1 line 40a: one-half, whoever paid [OPEN 12]
                 "dcfsa": H["dcfsa"] if on_fsa else ZERO, "dcfsa_sp": dcfsa_sp if on_fsa else None,
                 "forfeited": (lambda b, fz=fz: fz), "part3_expenses": expenses,
                 "part3_earned": (lambda e, r=r: (rhu(sp[r]["box1"]), rhu(sp[1 - r]["box1"]))),
                 "part2_earned": (lambda e: e)}
        rets.append(Return(year, "separate", opts, view, deps_r, inv, other, warnings, SPOUSE_TAGS[r]))
    # New York household credit, table 3: combined federal AGI, dependents on both returns + 2 (16 section 4)
    for R in rets:
        R.hh_income = rets[0].agi + rets[1].agi
        R.hh_size = len(rets[0].deps) + len(rets[1].deps) + 2

    # NY home: both spouses always have an IT-201, so the pair rule always applies (draft 8B) [OPEN 14]
    both_ny = rets[0].has_ny and rets[1].has_ny
    ny_home = home in NY_HOMES
    # NJ home: today's sum of New York tax; NY home: New York + city + Yonkers tax of both returns (draft 8B)
    pair_sum = (lambda c: sum((x["tax"] + x["local"] for x in c), ZERO)) if ny_home else \
        (lambda c: c[0]["tax"] + c[1]["tax"])
    limit = ITERATION_LIMIT if limit is None else limit
    ny_modes = ("standard", "itemize") if both_ny else (None,)

    def one_pass(c, fixed=None):
        """L3 for both returns. c = return A's five carried values then return B's (L1). fixed: (federal, New
        York) pair choices held by L6, else None (each pass makes its own choices)."""
        g = (c[0:5], c[5:10])
        state = [g[r][0] + g[r][1] + g[r][2] + g[r][3] + rets[r].state_contrib for r in (0, 1)]
        # (a) state and local returns read c(k-1); the New York pair choice of this pass is made here [OPEN 6, 7]
        if both_ny:
            cases = {mode: [rets[r].ny(state[r], mode) for r in (0, 1)] for mode in (fixed[1:] if fixed else ny_modes)}
            if fixed:
                ny_choice = fixed[1]
            else:
                ny_choice = "itemize" if pair_sum(cases["itemize"]) < pair_sum(cases["standard"]) else "standard"
            NY = cases[ny_choice]
        else:
            ny_choice = None
            NY = [rets[r].ny(state[r]) for r in (0, 1)]
        if ny_home:
            NJ = [rets[r].nj_nr_view() for r in (0, 1)]
        else:
            NJ = [rets[r].nj(NY[r], g[r][4]) for r in (0, 1)]   # care credit of c(k-1) (0: not allowed separately)
        n = [rets[r].guesses(NY[r], NJ[r]) for r in (0, 1)]    # (b) tax paid of c(k)
        state_k = [n[r][0] + n[r][1] + n[r][2] + n[r][3] + rets[r].state_contrib for r in (0, 1)]
        # (c) federal returns read c(k); federal pair rule: both standard or both itemize, lower combined
        # fed_total_tax, tie -> standard
        if fixed:
            fed_choice = fixed[0]
            FED = [rets[r].fed(state_k[r], fed_choice) for r in (0, 1)]
        else:
            fcases = {mode: [rets[r].fed(state_k[r], mode) for r in (0, 1)] for mode in ("standard", "itemize")}
            fed_choice = "itemize" if (fcases["itemize"][0]["total"] + fcases["itemize"][1]["total"] <
                                       fcases["standard"][0]["total"] + fcases["standard"][1]["total"]) else "standard"
            FED = fcases[fed_choice]
        c_k = n[0] + (FED[0]["care"],) + n[1] + (FED[1]["care"],)          # (d)
        return (NY, NJ, FED, (fed_choice, ny_choice)), c_k

    def score(p):
        NY_, NJ_, FED_, _ = p[0]
        vs = [rets[r].values(NY_[r], NJ_[r], FED_[r]) for r in (0, 1)]
        tt = sum((v[x] for v in vs for x in ("fed_total_tax", "payroll_total", "ny_tax", "nj_total_tax", "nyc_tax",
                                               "yonkers_tax")), ZERO)
        return (rhu(tt), rhu(vs[0]["fed_total_tax"] + vs[1]["fed_total_tax"]))

    c0 = rets[0].first_guesses() + (ZERO,) + rets[1].first_guesses() + (ZERO,)      # L2
    passes, j, k = _run_loop(c0, one_pass, limit)
    runs = [{"fixed": None, "passes": passes, "cycle": (j, k)}]
    combo = None
    if j is None:                                                       # L7
        report = passes[k - 1]
        warnings.append(NOT_CONVERGED)
    elif _within_a_dollar(passes[j:k]):                                 # L5
        report = passes[j + _pick(passes[j:k], score)]
    else:                                                               # L6
        cands = []
        for fixed in [(f, m) for f in ("standard", "itemize") for m in ny_modes]:
            ps, jj, kk = _run_loop(c0, lambda c, fixed=fixed: one_pass(c, fixed), limit)
            runs.append({"fixed": fixed, "passes": ps, "cycle": (jj, kk)})
            if jj is not None and _within_a_dollar(ps[jj:kk]):
                cands += [(fixed, p) for p in ps[jj:kk]]
        if cands:
            i = _pick(cands, lambda x: score(x[1]))
            combo, report = cands[i]
        else:
            report = passes[j + _pick(passes[j:k], score)]
        warnings.append(NOT_CONVERGED)
    NY, NJ, FED, choice = report[0]
    settled = j is not None and k - j == 1
    it = sum(len(x["passes"]) for x in runs) - 1

    vals = [rets[r].values(NY[r], NJ[r], FED[r]) for r in (0, 1)]
    for r in (0, 1):
        _amt_limit_warning(FED[r], warnings)
        _yonkers_cap_warning(NY[r], warnings)
    for r, R in enumerate(rets):
        # spec section 6 warnings (separate)
        if R.fed_addl > R.fed_addl_wh:
            warnings.append("%s owes Additional Medicare Tax that the employer did not withhold (separate-return "
                            "threshold $125,000)." % SPOUSE_TAGS[r])
    fsa_r = rets[dcfsa_sp]
    if H["dcfsa"] > 0:
        lim = SP(year, "separate")["fed"]["dcfsa_excl"]
        if rhu(H["dcfsa"]) > lim:
            warnings.append("Dependent care FSA above $%s is taxable when filing separately; the excess is added to "
                            "%s's wages." % (_fmt_money(lim), SPOUSE_TAGS[dcfsa_sp]))
        if fsa_r.n_care == 0:
            warnings.append("%s claims no child under 13, so the dependent care FSA is taxable on %s's separate "
                            "return." % (SPOUSE_TAGS[dcfsa_sp], SPOUSE_TAGS[dcfsa_sp]))
    if (H["deps"] or H["childcare"] > 0) and ny_home:      # draft section 3: no NJ child tax credit on an NJ-1040NR
        warnings.append("Filing separately while living together: no earned income credit and no child and dependent "
                        "care credit.")
    elif H["deps"] or H["childcare"] > 0:
        warnings.append("Filing separately while living together: no earned income credit, no child and dependent "
                        "care credit, and no New Jersey child tax credit.")

    # household values (spec section 11)
    hv = {}
    for k in vals[0]:
        if k in SEPARATE_SPECIAL:
            continue
        hv[k] = vals[0][k] + vals[1][k]
    sp_all = H["sp"]
    gross = rhu(sum(s["salary"] for s in sp_all) + H["interest"] + H["orddiv"] + H["stg"] + H["ltg"])
    total_tax = hv["fed_total_tax"] + hv["payroll_total"] + hv["ny_tax"] + hv["nj_total_tax"] + hv["nyc_tax"] + \
        hv["yonkers_tax"]
    pretax = sum(s["k401"] + s["health"] + s["hfsa"] + s["hsa"] + s["dcf"] for s in sp_all)
    hv["total_tax"] = total_tax
    hv["gross_income"] = gross
    hv["effective_rate"] = rhu(total_tax / gross, 4) if gross > 0 else ZERO
    hv["take_home"] = rhu(gross - total_tax - pretax)
    hv["donation_savings"] = 0
    hv["fed_itemizes"] = vals[0]["fed_itemizes"]
    hv["ny_itemizes"] = vals[0]["ny_itemizes"] or vals[1]["ny_itemizes"]
    hv["nj_uses_property_deduction"] = vals[0]["nj_uses_property_deduction"] or vals[1]["nj_uses_property_deduction"]
    hv["ny_income_pct"] = None                                  # [OPEN 16]
    hv["nj_nr_income_pct"] = None                               # draft section 11
    detail = {"returns": [rets[r].detail(NY[r], FED[r]) for r in (0, 1)], "rets": rets,
              "pairChoice": {"federal": choice[0], "ny": choice[1]}, "iterations": it + 1,
              # detail only (L8): per run (free, then each fixed combination) the choices and carried values per
              # pass in cents and the cycle (j, k); the reported pass and the combination it came from
              "runs": [{"fixed": x["fixed"], "cycle": x["cycle"], "passes": [p[0][3] + (_carry_key(p[1]),)
                                                                              for p in x["passes"]],
                        "totals": None if settled else [score(p) for p in x["passes"]]} for x in runs],
              "carried0": _carry_key(c0), "combination": combo, "settled": settled,
              "claimedBy": A["claim"], "childcareSpouse": ccs, "shares": A["shares"]}
    return hv, vals, detail


def _string_form(v):
    """Ruling 6: the value shown by its string form, as the page's script shows it (true, 2, 1.5, a,b)."""
    if v is True or v is False:
        return "true" if v else "false"
    if isinstance(v, float) and v == int(v):
        return str(int(v))
    if isinstance(v, list):
        return ",".join("" if x is None else _string_form(x) for x in v)
    if isinstance(v, dict):
        return "[object Object]"
    return str(v)


def _home(inp, warnings):
    """draft section 2, section 3 check 0b: missing (or null) -> "NJ"; matched exactly; unknown -> "NJ" with a
    warning [OPEN 24]."""
    v = inp.get("home")
    if v is None:
        return "NJ"
    if isinstance(v, str) and v in HOMES:
        return v
    warnings.append('Unknown home "%s"; New Jersey used.' % _string_form(v))
    return "NJ"


def _provisional_warnings(year, home, rets, warnings):
    """draft section 14: once, when the part is computed (city: NYC home; Yonkers: Yonkers home or a Yonkers
    worker; New York State: an IT-203, spec 8A, none on IT-201, Homes 28). Ruling Next year 23: the text names the
    tax year computed."""
    if NYC[year]["provisional"] and home == "NYC":
        warnings.append("New York City %d tax is provisional: %d forms not yet published." % (year, year))
    if YONKERS[year]["provisional"] and (home == "Yonkers" or any(R.yk_people for R in rets)):
        warnings.append("Yonkers %d tax is provisional: %d forms not yet published." % (year, year))
    if PARAMS[year]["ny_provisional"] and home == "NJ" and any(R.has_ny for R in rets):
        warnings.append("Provisional: NY %d forms not yet published; NY %d computed from enacted law." % (year, year))


# ---------------------------------------------------------------------------
# Extra Social Security from two or more employers (docs/spec.md section 17). Exact integer cents.
# ---------------------------------------------------------------------------
SS_CHECK_TOLERANCE_CENTS = 100     # spec 17.3, decisions SS 7: a page choice, the same every year
SS_KEYS = ("fed_excess_ss_credit", "fed_excess_ss_credit_a", "fed_excess_ss_credit_b")


def ss_max_cents(year):
    """spec 17.3 M: ss_max_tax of the year in cents."""
    return int(PARAMS[year]["ss_max_tax"] * 100)


def _ss_people(status):
    """spec 17.2: the people on the household's returns (section 16.3)."""
    return [0] if status in ("single", "hoh") else [0, 1]


def _ss_cents(v):
    """spec 16.2 Cents: half up to the cent of the shortest decimal string, exact at any size (1e300 included)."""
    x = D(str(v))
    with localcontext() as ctx:
        ctx.prec = max(50, x.adjusted() + 10)
        return int((x * 100).quantize(D(1), rounding=ROUND_HALF_UP))


def _ss_fmt(c):
    """spec 17.3 fill-ins <E>, <S>: c >= 0 cents as digits, '.', two digits."""
    return "%d.%02d" % (c // 100, c % 100)


def _ss_report(c):
    """spec 17.5 Reporting a cent amount (SS 14, SS 16), c exact integer cents of any size: whole dollars n = c // 100
    with |n| <= 2^53 -> the integer n; otherwise the double nearest c / 100 (half even), and when |c / 100| is above
    the largest double, that largest double with the sign of c. Never an infinity, never raises."""
    if c % 100 == 0 and abs(c // 100) <= SS_EXACT_INT_LIMIT:
        return c // 100
    if abs(c) > SS_LARGEST_DOUBLE_CENTS:                       # SS 16 saturation
        return sys.float_info.max if c > 0 else -sys.float_info.max
    return float(c // 100) if c % 100 == 0 else c / 100      # both correctly rounded, no overflow below the limit


SS_EXACT_INT_LIMIT = 2 ** 53                                    # spec 17.5: integers up to 2^53 are reported exactly
SS_LARGEST_DOUBLE_CENTS = int(sys.float_info.max) * 100         # the largest finite double, in exact cents


def ss_clean(inp, status, warnings):
    """spec 17.3 check S1. Returns {person index: E in cents, or None when not given} for the people of 17.2."""
    sps = inp.get("spouses") or []
    E = {}
    for i in _ss_people(status):
        s = sps[i] if i < len(sps) else None
        v = s.get("socialSecurityWithheld") if isinstance(s, dict) else None
        tag = SPOUSE_TAGS[i]
        if _wh_blank(v):
            E[i] = None
        elif not _wh_number(v):
            warnings.append("%s Social Security withheld is not a number; left blank." % tag)          # W1
            E[i] = None
        elif D(str(v)) < 0:
            warnings.append("%s Social Security withheld was negative; set to 0." % tag)               # W2
            E[i] = 0
        else:
            E[i] = _ss_cents(v)
    return E


def ss_own_figure(year, ss_wages):
    """spec 17.3 S: 6.2% of the person's Social Security wages (in cents, capped at the base), half up to the cent."""
    w = min(int(rhu(D(ss_wages) * 100)), int(PARAMS[year]["ss_base"] * 100))
    return (62 * w + 500) // 1000


def ss_notes(year, E, sp, warnings):
    """spec 17.3 checks S2 then S3, after every other check, numbers unchanged."""
    M, T = ss_max_cents(year), SS_CHECK_TOLERANCE_CENTS
    for i in sorted(E):
        e = E[i]
        if e is None:
            continue
        S = ss_own_figure(year, sp[i]["fica"])
        tag = SPOUSE_TAGS[i]
        if 0 < e < M and abs(e - S) > T:                                                              # W3
            warnings.append("%s Social Security withheld ($%s) differs from the $%s figured from the salary entered; "
                            "check box 4 of each W-2." % (tag, _ss_fmt(e), _ss_fmt(S)))
        if e > M and M - S > T:                                                                       # W4
            warnings.append("%s Social Security withheld ($%s) is more than the $%s figured from the salary entered; "
                            "the salary may leave out a job." % (tag, _ss_fmt(e), _ss_fmt(S)))


def _ss_set(values, parts, balance=None):
    """Insert the three keys after fed_withheld (spec 17.6 key order) and set fed_balance (spec 17.5), in cents."""
    C = parts[0] + parts[1]
    if balance is None:
        balance = 100 * (values["fed_total_tax"] - values["fed_withheld"] - values["fed_addl_medicare_withheld"]) - C
    out = {}
    for k, x in values.items():
        if k in SS_KEYS:
            continue
        if k == "fed_balance":
            x = _ss_report(balance)
        out[k] = x
        if k == "fed_withheld":
            out.update(zip(SS_KEYS, (_ss_report(C), _ss_report(parts[0]), _ss_report(parts[1]))))
    values.clear()
    values.update(out)
    return balance


def apply_ss_credit(year, status, E, values, returns=None):
    """spec 17.5 and 17.6 on finished output values (whole dollars): per person credit_i = max(0, E - M), never
    pooled; per return C and fed_balance. Separate: returns = the two returns' values, household = their sum in
    cents. Does nothing when no person of 17.2 has a given entry (invariant 1). Mutates the dicts."""
    if not any(e is not None for e in E.values()):
        return
    M = ss_max_cents(year)
    cr = [0, 0]
    for i, e in E.items():
        if e is not None:
            cr[i] = max(0, e - M)
    if status == "separate":
        B = [_ss_set(returns[r], [cr[0] if r == 0 else 0, cr[1] if r == 1 else 0]) for r in (0, 1)]
        _ss_set(values, cr, B[0] + B[1])
    else:
        _ss_set(values, cr)


def compute(inp, _with_savings=True, pass_limit=None):
    """pass_limit: the L7 limit for this call and its donation rerun (tests only); None = ITERATION_LIMIT."""
    warnings = []
    year = int(inp.get("year"))
    if year not in PARAMS:
        raise ValueError("year must be 2025, 2026 or 2027")   # spec 18.10.11
    status = _filing_status(inp, warnings)
    home = _home(inp, warnings)
    # spec: Options: a missing ny2026CharityUsesFederalFloor means false (NY gift line without the 0.5% floor)
    opts = {"ny2026CharityUsesFederalFloor": False, "niitStateTaxAllocation": "prorate"}
    opts.update(inp.get("options") or {})
    ss_E = ss_clean(inp, status, warnings)              # spec 17.3 S1 (warning order is not part of the contract)
    H = _prepare(inp, year, status, warnings, home)
    rets = None
    if status == "separate":
        v, rets, detail = _compute_separate(year, opts, H, inp, warnings, home, pass_limit)
        R_list = detail.pop("rets")
    else:
        v, detail, R1 = _compute_one(year, status, opts, H, warnings, home, pass_limit)
        R_list = [R1]
    _provisional_warnings(year, home, R_list, warnings)
    ss_notes(year, ss_E, H["sp"], warnings)             # spec 17.3 S2, S3: after every other check
    if _with_savings:
        inp0 = copy.deepcopy(inp)
        inp0["donations"] = 0
        r0 = compute(inp0, False, pass_limit)          # L8: the rerun follows L1 to L7 on its own
        v["donation_savings"] = r0["values"]["total_tax"] - v["total_tax"]
        if rets is not None:
            for r in (0, 1):
                rets[r]["donation_savings"] = r0["returns"][r]["values"]["total_tax"] - rets[r]["total_tax"]
    uniq = warnings
    if rets is not None:
        # separate: one list for the household, each string once (spec section 11)
        seen, uniq = set(), []
        for w in warnings:
            if w not in seen:
                seen.add(w)
                uniq.append(w)
    res = {"filingStatus": status, "home": home, "values": _out(v), "warnings": uniq, "detail": detail}
    if rets is not None:
        res["returns"] = [{"spouse": r, "values": _out(rets[r])} for r in (0, 1)]
    apply_ss_credit(year, status, ss_E, res["values"], [x["values"] for x in res["returns"]] if rets is not None else None)
    if _with_savings:
        # helper draft section 7: runs once on the finished result, never inside the donation rerun
        people = [{"workState": H["sp"][i]["ws"], "salary": H["sp"][i]["salary"], "yonkersWorker": H["sp"][i]["yk"],
                   "paystub": _raw_paystub(inp, i)} for i in (0, 1)]
        rvals = [x["values"] for x in res["returns"]] if rets is not None else [res["values"]]
        plan = plan_withholding(year, status, home, people, inp.get("withholdingPlan"), rvals)
        if plan is not None:
            res["withholdingPlan"] = plan
        # spec 20.4: the plan for next year, after section 16, on the same finished result
        sps = inp.get("spouses") or []
        npeople = [{"workState": H["sp"][i]["ws"], "salary": H["sp"][i]["salary"], "yonkersWorker": H["sp"][i]["yk"],
                    "k401": H["sp"][i]["k401"], "healthPremiums": H["sp"][i]["health"], "healthFsa": H["sp"][i]["hfsa"],
                    "hsa": H["sp"][i]["hsa"], "dcfsa": H["sp"][i]["dcf"],
                    "nextYear": sps[i].get("nextYear") if i < len(sps) and isinstance(sps[i], dict) else None}
                   for i in (0, 1)]
        nplan = plan_next_year(year, status, home, npeople, inp.get("withholdingPlan"), rvals)
        if nplan is not None:
            res["nextYearPlan"] = nplan
    return res


# ---------------------------------------------------------------------------
# Withholding helper (docs/spec.md section 16). Integer arithmetic only: cents until
# section 7.2 step 2, whole dollars after. Python ints are exact, so the section 7.4 split needs no special care.
# ---------------------------------------------------------------------------
WH_TAXES = ("fed", "ny", "nyc", "yonkers", "nj")
WH_TAX_NAME = {"fed": "federal", "ny": "New York State", "nyc": "New York City", "yonkers": "Yonkers", "nj": "New Jersey"}
WH_FREQS = ("weekly", "biweekly", "semimonthly", "monthly")
HELPER_EXTRA_WARN_PERCENT = 50     # research 30 decision 7 (a page choice, the same every year); draft D2, 7.9


def _wh_params(provisional, last_due, ny_due, nj_due):
    return {
        # draft section 10: research 29 1c and 6, Pub 15-T Table 3 (W3 p.10, W4 p.9); NYS-50-T-Y Table P (N7 p.25)
        "periodsPerYear": {"weekly": 52, "biweekly": 26, "semimonthly": 24, "monthly": 12},
        # draft C4; research 32 CHECK 6 (at most 53 weekly / 27 biweekly paydays in a 365 or 366 day year)
        "maxChecksLeft": {"weekly": 53, "biweekly": 27, "semimonthly": 24, "monthly": 12},
        "safeHarbourProvisional": provisional,      # R9; research 32 section 1 (2026 Form 2210 draft only, P3)
        "fedSafeHarbourPercent": 90,                # Form 2210 line 5 (P1; 2026 draft P3)
        "fedNoPenaltyBelow": 1000,                  # Form 2210 lines 4 and 7 (P1; P3)
        "fedLastDueDate": last_due,                 # Form 1040-ES 4th payment (P13, P14)
        "nySafeHarbourPercent": 90,                 # IT-2105.9 line 13 (P11); N12, N13
        "nyNoPenaltyBelowPerTax": 300,              # IT-2105.9 line 15, IT-2105.9-I line 15 (P11, P12); R1
        "nyLastDueDate": ny_due,                    # IT-2105-I (P15, P16); also New York City and Yonkers
        "njSafeHarbourPercent": 80,                 # NJ-2210 line 4a (J5, P6, P7)
        "njNoPenaltyBelow": 400,                    # NJ-2210 line 3, NJ-2210NR (P6 to P9)
        "njLastDueDate": nj_due,                    # NJ-2210 "(D) Jan 15" (P6, P7); NJ-1040-ES (P17)
    }


WITHHOLDING = {2025: _wh_params(False, "2026-01-15", "2026-01-15", "2026-01-15"),
               2026: _wh_params(True, "2027-01-15", "2027-01-15", "2027-01-15")}
# spec 18.10.7: federal 2028-01-18 worked out from law (Y50 6654(c)(2), 7503), New Jersey 2028-01-18 final (Y40),
# New York null (no 2027 date, Next year 21); safe-harbour figures carried over (item 19), so provisional
WITHHOLDING[2027] = _wh_params(True, "2028-01-18", None, "2028-01-18")
WH_DUE_KEY = {"fed": "fedLastDueDate", "ny": "nyLastDueDate", "nyc": "nyLastDueDate", "yonkers": "nyLastDueDate",
              "nj": "njLastDueDate"}


def _raw_paystub(inp, i):
    sps = inp.get("spouses") or []
    s = sps[i] if i < len(sps) else None
    return s.get("paystub") if isinstance(s, dict) else None


def _wh_blank(v):
    """draft Terms: missing, null or the empty string."""
    return v is None or (isinstance(v, str) and v == "")


def _wh_number(v):
    """draft Terms: a finite number; a boolean is never a number."""
    if isinstance(v, bool) or not isinstance(v, (int, float, Decimal)):
        return False
    return D(str(v)).is_finite()


def _wh_cents(v):
    """draft Terms: half up to the cent of the decimal value, as whole cents."""
    return int(rhu(D(str(v)), 2) * 100)


def _wh_floor(x):
    return int(D(x).to_integral_value(rounding=ROUND_FLOOR))


def _wh_sub(obj, key):
    return obj.get(key) if isinstance(obj, dict) else None


def _wh_stub_entries(ps):
    """The 14 stub entries (draft section 3) of a JSON-object paystub."""
    e = [ps.get("frequency"), ps.get("checksLeft"), ps.get("checksBeforeChange"), ps.get("payPerCheck")]
    for grp in ("withheldToDate", "withheldPerCheck"):
        e += [_wh_sub(ps.get(grp), j) for j in WH_TAXES]
    return e


def _wh_given(ps):
    return isinstance(ps, dict) and not all(_wh_blank(x) for x in _wh_stub_entries(ps))


def _wh_person(i, person, home, W, warn):
    """draft section 4 checks V1 to V7 for one person with a given paystub. Returns the cleaned person."""
    tag = SPOUSE_TAGS[i]
    ws = person["workState"]
    yk_worker = bool(person.get("yonkersWorker")) and ws == "NY" and home != "Yonkers"
    p = {"i": i, "ws": ws, "salary": D(person.get("salary") or 0), "ykw": yk_worker, "given": False, "v1": False,
         "active": False, "n": 0, "b": 0, "m": 0, "N": 0, "p": 0,
         "wtd": {j: None for j in WH_TAXES}, "wpc": {j: None for j in WH_TAXES}}
    ps = person.get("paystub")
    if not _wh_given(ps):
        return p
    p["given"] = True
    if ws == "none":                                   # V1
        p["v1"] = True
        warn("%s has no job; pay stub entries ignored." % tag)
        return p
    freq = ps.get("frequency")                          # V2
    f_ok = False
    if not _wh_blank(freq):
        if isinstance(freq, str) and freq in WH_FREQS:
            f_ok = True
        else:
            warn("%s pay frequency is not known; use weekly, biweekly, semimonthly or monthly." % tag)
    n_ok, n = False, 0
    if f_ok:                                            # V3
        v = ps.get("checksLeft")
        if _wh_blank(v):
            pass
        elif not _wh_number(v):
            warn("%s paychecks left is not a number; left blank." % tag)
        else:
            dv = D(str(v))
            M = W["maxChecksLeft"][freq]
            used = 0 if dv < 0 else _wh_floor(dv)
            used = min(used, M)
            if D(used) != dv:
                warn("%s paychecks left must be a whole number from 0 to %d; set to %d." % (tag, M, used))
            n_ok, n = True, used
    b = 0
    if f_ok and n_ok:                                   # V4
        v = ps.get("checksBeforeChange")
        if _wh_blank(v):
            b = 0
        elif not _wh_number(v):
            warn("%s paychecks before the change is not a number; left blank." % tag)
            b = 0
        else:
            dv = D(str(v))
            used = 0 if dv < 0 else _wh_floor(dv)
            used = min(used, n)
            if D(used) != dv:
                warn("%s paychecks before the change must be a whole number from 0 to paychecks left; set to %d."
                     % (tag, used))
            b = used
    pay_ok, pay = False, 0                              # V5
    v = ps.get("payPerCheck")
    label = "%s pay per paycheck" % tag
    if _wh_blank(v):
        pass
    elif not _wh_number(v):
        warn("%s is not a number; left blank." % label)
    else:
        pay_ok = True
        if D(str(v)) < 0:
            warn("%s was negative; set to 0." % label)
            pay = 0
        else:
            pay = _wh_cents(v)
    for grp, key, words in (("withheldToDate", "wtd", "withheld so far"), ("withheldPerCheck", "wpc", "withheld per paycheck")):
        for j in WH_TAXES:                              # V6
            v = _wh_sub(ps.get(grp), j)
            label = "%s %s %s" % (tag, WH_TAX_NAME[j], words)
            if _wh_blank(v):
                continue
            if not _wh_number(v):
                warn("%s is not a number; left blank." % label)
                continue
            if D(str(v)) < 0:
                warn("%s was negative; set to 0." % label)
                p[key][j] = 0
            else:
                p[key][j] = _wh_cents(v)
    if f_ok and n_ok and pay_ok:
        p.update(active=True, n=n, b=b, m=n - b, N=W["periodsPerYear"][freq], p=pay)
    else:                                               # V7
        warn("%s withholding plan needs pay frequency, paychecks left and pay per paycheck." % tag)
    return p


def _wh_roles(p, home, j):
    """draft section 5 for an active person: (required, optional, form line or None)."""
    ws, ny_w, nj_w = p["ws"], p["ws"] == "NY", p["ws"] == "NJ"
    if j == "fed":
        return True, False, "W4"
    if j == "ny":
        return ny_w, nj_w and home in NY_HOMES, "IT2104_LINE3" if ny_w else None
    if j == "nyc":
        return home == "NYC" and ny_w, home == "NYC" and nj_w, "IT2104_LINE4" if home == "NYC" and ny_w else None
    if j == "yonkers":
        return ((home == "Yonkers" and ny_w) or p["ykw"], home == "Yonkers" and nj_w,
                "IT2104_LINE5" if home == "Yonkers" and ny_w else None)
    return nj_w, home == "NJ" and ny_w, "NJW4_LINE5" if nj_w else None


def _wh_split(D_, E, a):
    """draft section 7.4: D_ split over the eligible people E (one or two), exact integers. Returns {i: d_i}."""
    if len(E) == 1:
        return {E[0]["i"]: D_}
    if a is None:
        w = [E[0]["p"] * E[0]["n"], E[1]["p"] * E[1]["n"]]
        if w[0] == 0 and w[1] == 0:
            w = [1, 1]
    else:
        w = [a, 10000 - a]
    W_ = w[0] + w[1]
    small = 0 if w[0] <= w[1] else 1
    d_small = (2 * D_ * w[small] + W_) // (2 * W_)
    return {E[small]["i"]: d_small, E[1 - small]["i"]: D_ - d_small}


def _wh_penalty(T_p, paid, pct, floor):
    """draft section 8 general form."""
    if pct is None or floor is None:
        return None
    required = (T_p * pct + 99) // 100 if T_p > 0 else 0
    by_percent = max(0, required - paid)
    by_small = max(0, T_p - paid - floor + 1)
    return min(by_percent, by_small)


def plan_withholding(year, status, home, people, withholding_plan, return_values):
    """draft section 12 stage: year, filing status, home, the cleaned people (workState, salary, yonkersWorker, raw
    paystub; two entries), the raw withholdingPlan and per return the values dict (the eleven keys of section 12 are read).
    Returns what result.withholdingPlan holds, or None when the helper is not requested."""
    W = WITHHOLDING[year]
    groups = [[0], [1]] if status == "separate" else [[0]] if status in ("single", "hoh") else [[0, 1]]
    on_returns = [i for g in groups for i in g]
    if not any(_wh_given(people[i].get("paystub")) for i in on_returns):
        return None
    warnings = []

    def warn(s):
        if s not in warnings:
            warnings.append(s)

    P = {i: _wh_person(i, people[i], home, W, warn) for i in on_returns}
    a = None
    if status == "joint":                               # V8
        v = _wh_sub(withholding_plan, "extraShareA")
        if not _wh_blank(v) and _wh_number(v):
            share = D(str(v))
            if share < 0:
                warn("withholdingPlan.extraShareA must be between 0 and 1; set to 0.")
                share = D(0)
            elif share > 1:
                warn("withholdingPlan.extraShareA must be between 0 and 1; set to 1.")
                share = D(1)
            a = int(rhu(share, 4) * 10000)
    plans = []
    for r, g in enumerate(groups):
        ppl = [P[i] for i in g]
        if not any(p["given"] and not p["v1"] for p in ppl):
            status_r = "NO_INPUT"
        else:
            bad = any(p["given"] and not p["v1"] and not p["active"] for p in ppl)
            no_stub = [p for p in ppl if p["ws"] in ("NY", "NJ") and p["salary"] > 0 and not p["given"]]
            for p in no_stub:
                warn("%s works but has no pay stub entries; the withholding plan for this return is incomplete."
                     % SPOUSE_TAGS[p["i"]])
            status_r = "INCOMPLETE" if bad or no_stub else "READY"
        if status_r != "READY":
            plans.append({"status": status_r, "people": list(g), "fed": None, "ny": None, "nyc": None, "yonkers": None,
                          "nj": None, "penalty_free": None})
            continue
        plans.append(_wh_return(year, home, W, ppl, g, a, return_values[r], warn))
    return {"returns": plans, "warnings": warnings}


def _wh_return(year, home, W, ppl, g, a, vals, warn):
    act = [p for p in ppl if p["active"]]
    # spec 17.8: the excess Social Security credit in whole dollars rounded down, F = floor(C / 100); absent: 0.
    # C is the Cents value of the reported double (saturated per SS 16 when huge), not the exact cents of 17.5
    c_ss = vals.get("fed_excess_ss_credit")
    F = _ss_cents(c_ss) // 100 if _wh_number(c_ss) else 0
    T = {"fed": vals["fed_total_tax"] - vals["fed_addl_medicare_withheld"] - F, "ny": vals["ny_tax"], "nyc": vals["nyc_tax"],
         "yonkers": vals["yonkers_tax"], "nj": vals["nj_total_tax"]}
    out = {"status": "READY", "people": list(g)}
    for j in WH_TAXES:
        roles = {p["i"]: _wh_roles(p, home, j) for p in act}
        person = {p["i"]: {"spouse": p["i"], "line": "NONE", "share": 0, "checks": p["m"] if p["active"] else 0,
                           "extra_per_check": 0, "step3_add": 0, "over_per_check": 0} for p in ppl}
        plan = {"status": None, "reason": "NONE", "tax": T[j], "projected_withheld": None, "remaining": None,
                "extra_total": 0, "direct_payment": 0, "due_date": None, "balance_after": None}
        missing = False
        for p in act:                                   # section 4 "Partial entries"
            if roles[p["i"]][0] and (p["wtd"][j] is None or (p["wpc"][j] is None and p["n"] > 0)):
                missing = True
                warn("%s %s withheld so far and withheld per paycheck are both needed." % (SPOUSE_TAGS[p["i"]], WH_TAX_NAME[j]))
        if missing:
            plan["status"] = "MISSING_INPUT"
        else:
            P_ = sum((p["wtd"][j] or 0) + (p["wpc"][j] or 0) * p["n"] for p in act)
            proj = (P_ + 50) // 100
            rem = T[j] - proj
            plan.update(projected_withheld=proj, remaining=rem)
            applicable = any(roles[i][0] or roles[i][1] for i in roles)
            has_line = [p for p in act if roles[p["i"]][2] is not None]
            E = [p for p in has_line if p["m"] > 0]
            if not applicable and T[j] == 0 and P_ == 0:
                plan.update(status="NOT_APPLICABLE", balance_after=rem)
            elif rem == 0:
                plan.update(status="BALANCED", balance_after=rem)
            elif rem > 0 and E:                           # 7.5 increase
                s = _wh_split(rem, E, a)
                total = 0
                for p in E:
                    pp = person[p["i"]]
                    pp["share"] = s[p["i"]]
                    e = (s[p["i"]] + p["m"] - 1) // p["m"] if s[p["i"]] > 0 else 0
                    pp["extra_per_check"] = e
                    total += e * p["m"]
                    if e > 0:
                        ln = roles[p["i"]][2]
                        pp["line"] = "W4_STEP4C" if ln == "W4" else ln
                plan.update(status="INCREASE", extra_total=total, balance_after=rem - total)
            elif rem > 0:                                 # 7.5 pay directly
                if has_line:
                    plan.update(status="PAY_DIRECTLY_TOO_LATE", reason="TOO_LATE")
                else:
                    if j == "yonkers" and any(p["ykw"] for p in act):
                        reason = "ASK_EMPLOYER_YONKERS"
                    elif any(roles[p["i"]][1] for p in act):
                        reason = "OUT_OF_STATE_EMPLOYER"
                    else:
                        reason = "NO_JOB_FOR_TAX"
                    plan.update(status="PAY_DIRECTLY_NO_LINE", reason=reason)
                plan.update(direct_payment=rem, due_date=W[WH_DUE_KEY[j]], balance_after=0)
            elif j == "fed":                              # 7.6 federal excess
                X = -rem
                if not E:
                    plan.update(status="OVER_WITHHELD", reason="TOO_LATE", balance_after=rem)
                else:
                    x = _wh_split(X, E, a)
                    step3, applied, capped = {}, 0, False
                    for p in E:
                        xi = x[p["i"]]
                        person[p["i"]]["share"] = xi
                        if xi <= 0:
                            step3[p["i"]] = 0
                            continue
                        wpc = p["wpc"]["fed"] or 0
                        if xi * 100 <= wpc * p["m"]:
                            st = xi * p["N"] // p["m"]
                        else:
                            st = wpc * p["N"] // 100
                            capped = True
                        step3[p["i"]] = st
                        applied += st * p["m"] // p["N"]
                    if sum(step3.values()) == 0:
                        for p in E:
                            person[p["i"]]["over_per_check"] = x[p["i"]] // p["m"]
                        plan.update(status="OVER_WITHHELD", balance_after=rem)
                    else:
                        for p in E:
                            if step3[p["i"]] > 0:
                                person[p["i"]]["step3_add"] = step3[p["i"]]
                                person[p["i"]]["line"] = "W4_STEP3"
                        plan.update(status="DECREASE_STEP3_CAPPED" if capped else "DECREASE_STEP3",
                                    balance_after=rem + applied)
            else:                                         # 7.7 New York and New Jersey excess
                plan.update(status="OVER_WITHHELD", balance_after=rem)
                if not E:
                    plan["reason"] = "TOO_LATE" if has_line else "NONE"
                else:
                    x = _wh_split(-rem, E, a)
                    for p in E:
                        person[p["i"]]["share"] = x[p["i"]]
                        person[p["i"]]["over_per_check"] = x[p["i"]] // p["m"]
        plan["people"] = [person[i] for i in g]
        out[j] = plan
    for p in act:                                       # 7.9 large-extra warnings
        e_sum = sum(out[j]["people"][g.index(p["i"])]["extra_per_check"] for j in WH_TAXES)
        if e_sum <= 0:
            continue
        w_sum = sum(p["wpc"][j] or 0 for j in WH_TAXES)
        tag = SPOUSE_TAGS[p["i"]]
        if e_sum * 100 + w_sum > p["p"]:
            warn("%s extra withholding plus what is already withheld is more than each paycheck; an employer cannot "
                 "withhold more than the pay, so pay the rest directly." % tag)
        elif e_sum * 100 * 100 > HELPER_EXTRA_WARN_PERCENT * p["p"]:
            warn("%s extra withholding is more than half of each paycheck." % tag)
    # section 8: penalty-free amount
    miss = lambda *js: any(out[j]["status"] == "MISSING_INPUT" for j in js)
    credits = vals["nj_property_credit"] + vals["nj_eitc"] + vals["nj_care_credit"] + vals["nj_ctc"]
    pf = {"fed": None, "ny": None, "nj": None, "provisional": W["safeHarbourProvisional"]}
    if not miss("fed"):
        pf["fed"] = _wh_penalty(vals["fed_total_tax"], out["fed"]["projected_withheld"] + vals["fed_addl_medicare_withheld"] + F,
                                W["fedSafeHarbourPercent"], W["fedNoPenaltyBelow"])
    if not miss("ny", "nyc", "yonkers"):
        k = 0
        if home in NY_HOMES or any(p["ws"] == "NY" for p in ppl):
            k += 1
        if home == "NYC":
            k += 1
        if home == "Yonkers" or any(p["ykw"] for p in ppl):
            k += 1
        per = W["nyNoPenaltyBelowPerTax"]
        pf["ny"] = _wh_penalty(vals["ny_tax"] + vals["nyc_tax"] + vals["yonkers_tax"],
                               sum(out[j]["projected_withheld"] for j in ("ny", "nyc", "yonkers")),
                               W["nySafeHarbourPercent"], None if per is None else per * k)
    if not miss("nj"):
        pf["nj"] = _wh_penalty(vals["nj_total_tax"] + credits, out["nj"]["projected_withheld"] + credits,
                               W["njSafeHarbourPercent"], W["njNoPenaltyBelow"])
    out["penalty_free"] = pf
    return out


# ---------------------------------------------------------------------------
# Spec 19: employer withholding per paycheck. Integer cents, round_half_up only (19.2).
# Tables are the spec 19.11 text (dollars as printed), parsed to cents. Sources: research 35, K ids.
# ---------------------------------------------------------------------------
def round_half_up(n, d):
    """19.2 roundHalfUp(n, d) = floor((2n + d) / 2d), integers n >= 0, d > 0."""
    return (2 * n + d) // (2 * d)


def _cents(s):
    return int(D(s.strip().replace(",", "")) * 100)


def _units(s, scale):
    """A rate string ("0.0390", "6.1%", "22%") as an integer in 1/scale units."""
    s = s.strip()
    if s.endswith("%"):
        return int(D(s[:-1]) * scale / 100)
    return int(D(s) * scale)


def _rows(text):
    return [r.split(":", 1) for r in text.split(";")]


def _fed_table(text):
    """19.11.1 "at least: tentative amount + rate" -> [(A cents, C cents, r percent)]."""
    out = []
    for edge, rest in _rows(text):
        c, r = rest.split("+")
        out.append((_cents(edge), _cents(c), _units(r, 100)))
    return out


def _ny_table(text):
    """19.11.3 / 19.11.4 "column 1: column 4, column 5" (+ "Method 3 from S") -> (lines, S or None)."""
    lines, start = [], None
    for part in text.split(";"):
        part = part.strip()
        if part.startswith("Method 3 from"):
            start = _cents(part[len("Method 3 from"):])
            continue
        edge, rest = part.split(":", 1)
        r, e = rest.split(",", 1)
        lines.append((_cents(edge), _units(r, 10000), _cents(e)))
    return lines, start


def _yonkers_nr_table(text):
    """19.11.5 "at least: exemption amount"; "no tax" -> None."""
    return [(_cents(edge), None if rest.strip() == "no tax" else _cents(rest)) for edge, rest in _rows(text)]


def _nj_table(text):
    """19.11.6 "Over: base amount + rate" -> [(O cents, E cents, r thousandths)]."""
    out = []
    for edge, rest in _rows(text):
        e, r = rest.split("+")
        out.append((_cents(edge), _cents(e), _units(r, 1000)))
    return out


PAY_N = {"weekly": 52, "biweekly": 26, "semimonthly": 24, "monthly": 12}   # 19.1, K1 p.10 Table 3

# 19.11.1 (2026 K3 p.12; 2027 K1 p.12). Keys (status, box).
_FED_TEXT = {
    2026: {
        ("joint", False): "0: 0 + 0%; 19,300: 0 + 10%; 44,100: 2,480 + 12%; 120,100: 11,600 + 22%; 230,700: 35,932 + 24%; 422,850: 82,048 + 32%; 531,750: 116,896 + 35%; 788,000: 206,583.50 + 37%",
        ("joint", True): "0: 0 + 0%; 16,100: 0 + 10%; 28,500: 1,240 + 12%; 66,500: 5,800 + 22%; 121,800: 17,966 + 24%; 217,875: 41,024 + 32%; 272,325: 58,448 + 35%; 400,450: 103,291.75 + 37%",
        ("single", False): "0: 0 + 0%; 7,500: 0 + 10%; 19,900: 1,240 + 12%; 57,900: 5,800 + 22%; 113,200: 17,966 + 24%; 209,275: 41,024 + 32%; 263,725: 58,448 + 35%; 648,100: 192,979.25 + 37%",
        ("single", True): "0: 0 + 0%; 8,050: 0 + 10%; 14,250: 620 + 12%; 33,250: 2,900 + 22%; 60,900: 8,983 + 24%; 108,938: 20,512 + 32%; 136,163: 29,224 + 35%; 328,350: 96,489.63 + 37%",
        ("hoh", False): "0: 0 + 0%; 15,550: 0 + 10%; 33,250: 1,770 + 12%; 83,000: 7,740 + 22%; 121,250: 16,155 + 24%; 217,300: 39,207 + 32%; 271,750: 56,631 + 35%; 656,150: 191,171 + 37%",
        ("hoh", True): "0: 0 + 0%; 12,075: 0 + 10%; 20,925: 885 + 12%; 45,800: 3,870 + 22%; 64,925: 8,077.50 + 24%; 112,950: 19,603.50 + 32%; 140,175: 28,315.50 + 35%; 332,375: 95,585.50 + 37%",
    },
    2027: {
        ("joint", False): "0: 0 + 0%; 20,300: 0 + 10%; 45,900: 2,560 + 12%; 124,350: 11,974 + 22%; 238,550: 37,098 + 24%; 436,950: 84,714 + 32%; 549,400: 120,698 + 35%; 813,950: 213,290.50 + 37%",
        ("joint", True): "0: 0 + 0%; 16,600: 0 + 10%; 29,400: 1,280 + 12%; 68,625: 5,987 + 22%; 125,725: 18,549 + 24%; 224,925: 42,357 + 32%; 281,150: 60,349 + 35%; 413,425: 106,645.25 + 37%",
        ("single", False): "0: 0 + 0%; 8,000: 0 + 10%; 20,800: 1,280 + 12%; 60,025: 5,987 + 22%; 117,125: 18,549 + 24%; 216,325: 42,357 + 32%; 272,550: 60,349 + 35%; 669,375: 199,237.75 + 37%",
        ("single", True): "0: 0 + 0%; 8,300: 0 + 10%; 14,700: 640 + 12%; 34,313: 2,993.50 + 22%; 62,863: 9,274.50 + 24%; 112,463: 21,178.50 + 32%; 140,575: 30,174.50 + 35%; 338,988: 99,618.88 + 37%",
        ("hoh", False): "0: 0 + 0%; 16,325: 0 + 10%; 34,575: 1,825 + 12%; 85,975: 7,993 + 22%; 125,425: 16,672 + 24%; 224,625: 40,480 + 32%; 280,875: 58,480 + 35%; 677,675: 197,360 + 37%",
        ("hoh", True): "0: 0 + 0%; 12,463: 0 + 10%; 21,588: 912.50 + 12%; 47,288: 3,996.50 + 22%; 67,013: 8,336 + 24%; 116,613: 20,240 + 32%; 144,738: 29,240 + 35%; 343,138: 98,680 + 37%",
    },
}

# 19.11.3 New York State Method 2 lines and Method 3 start (2026 K14 pp.17, 19; 2027 K11).
_NYS_TEXT = {
    2026: {
        ("single", 52): "0: 0.0390, 0.00; 163: 0.0440, 6.38; 225: 0.0515, 9.08; 267: 0.0540, 11.27; 1,551: 0.0590, 80.58; 1,862: 0.0703, 98.90; 2,070: 0.0753, 113.58; 3,032: 0.0640, 186.02; 4,142: 0.1144, 257.10; 5,104: 0.0735, 367.13; Method 3 from 20,722",
        ("single", 26): "0: 0.0390, 0.00; 327: 0.0440, 12.77; 450: 0.0515, 18.15; 535: 0.0540, 22.54; 3,102: 0.0590, 161.15; 3,723: 0.0703, 197.81; 4,140: 0.0753, 227.15; 6,063: 0.0640, 372.04; 8,285: 0.1144, 514.19; 10,208: 0.0735, 734.27; Method 3 from 41,444",
        ("single", 24): "0: 0.0390, 0.00; 354: 0.0440, 13.83; 488: 0.0515, 19.67; 579: 0.0540, 24.42; 3,360: 0.0590, 174.58; 4,033: 0.0703, 214.29; 4,485: 0.0753, 246.08; 6,569: 0.0640, 403.04; 8,975: 0.1144, 557.04; 11,058: 0.0735, 795.46; Method 3 from 44,898",
        ("single", 12): "0: 0.0390, 0.00; 708: 0.0440, 27.67; 975: 0.0515, 39.33; 1,158: 0.0540, 48.83; 6,721: 0.0590, 349.17; 8,067: 0.0703, 428.58; 8,971: 0.0753, 492.17; 13,138: 0.0640, 806.08; 17,950: 0.1144, 1,114.08; 22,117: 0.0735, 1,590.92; Method 3 from 89,796",
        ("married", 52): "0: 0.0390, 0.00; 163: 0.0440, 6.38; 225: 0.0515, 9.08; 267: 0.0540, 11.27; 1,551: 0.0590, 80.58; 1,862: 0.0657, 98.90; 2,070: 0.0707, 112.60; 3,032: 0.0801, 180.54; 4,068: 0.0640, 263.62; 6,215: 0.1349, 401.04; 7,177: 0.0735, 530.77; 20,722: 0.0765, 1,526.33; Method 3 from 41,449",
        ("married", 26): "0: 0.0390, 0.00; 327: 0.0440, 12.77; 450: 0.0515, 18.15; 535: 0.0540, 22.54; 3,102: 0.0590, 161.15; 3,723: 0.0657, 197.81; 4,140: 0.0707, 225.19; 6,063: 0.0801, 361.08; 8,137: 0.0640, 527.23; 12,431: 0.1349, 802.08; 14,354: 0.0735, 1,061.54; 41,444: 0.0765, 3,052.65; Method 3 from 82,898",
        ("married", 24): "0: 0.0390, 0.00; 354: 0.0440, 13.83; 488: 0.0515, 19.67; 579: 0.0540, 24.42; 3,360: 0.0590, 174.58; 4,033: 0.0657, 214.29; 4,485: 0.0707, 243.96; 6,569: 0.0801, 391.17; 8,815: 0.0640, 571.17; 13,467: 0.1349, 868.92; 15,550: 0.0735, 1,150.00; 44,898: 0.0765, 3,307.04; Method 3 from 89,806",
        ("married", 12): "0: 0.0390, 0.00; 708: 0.0440, 27.67; 975: 0.0515, 39.33; 1,158: 0.0540, 48.83; 6,721: 0.0590, 349.17; 8,067: 0.0657, 428.58; 8,971: 0.0707, 487.92; 13,138: 0.0801, 782.33; 17,629: 0.0640, 1,142.33; 26,933: 0.1349, 1,737.83; 31,100: 0.0735, 2,300.00; 89,796: 0.0765, 6,614.08; Method 3 from 179,613",
    },
    2027: {
        ("single", 52): "0: 0.0380, 0.00; 163: 0.0430, 6.21; 225: 0.0505, 8.87; 267: 0.0530, 11.00; 1,551: 0.0580, 79.02; 1,862: 0.0694, 97.04; 2,070: 0.0744, 111.52; 3,032: 0.0630, 183.02; 4,142: 0.1187, 252.98; 5,104: 0.0735, 367.13; Method 3 from 20,722",
        ("single", 26): "0: 0.0380, 0.00; 327: 0.0430, 12.42; 450: 0.0505, 17.73; 535: 0.0530, 22.00; 3,102: 0.0580, 158.04; 3,723: 0.0694, 194.08; 4,140: 0.0744, 223.04; 6,063: 0.0630, 366.04; 8,285: 0.1187, 505.96; 10,208: 0.0735, 734.27; Method 3 from 41,444",
        ("single", 24): "0: 0.0380, 0.00; 354: 0.0430, 13.46; 488: 0.0505, 19.21; 579: 0.0530, 23.83; 3,360: 0.0580, 171.21; 4,033: 0.0694, 210.25; 4,485: 0.0744, 241.63; 6,569: 0.0630, 396.54; 8,975: 0.1187, 548.13; 11,058: 0.0735, 795.46; Method 3 from 44,898",
        ("single", 12): "0: 0.0380, 0.00; 708: 0.0430, 26.92; 975: 0.0505, 38.42; 1,158: 0.0530, 47.67; 6,721: 0.0580, 342.42; 8,067: 0.0694, 420.50; 8,971: 0.0744, 483.25; 13,138: 0.0630, 793.08; 17,950: 0.1187, 1,096.25; 22,117: 0.0735, 1,590.92; Method 3 from 89,796",
        ("married", 52): "0: 0.0380, 0.00; 163: 0.0430, 6.21; 225: 0.0505, 8.87; 267: 0.0530, 11.00; 1,551: 0.0580, 79.02; 1,862: 0.0647, 97.04; 2,070: 0.0697, 110.54; 3,032: 0.0792, 177.52; 4,068: 0.0630, 259.56; 6,215: 0.1414, 394.83; 7,177: 0.0735, 530.75; 20,722: 0.0765, 1,526.33; Method 3 from 41,449",
        ("married", 26): "0: 0.0380, 0.00; 327: 0.0430, 12.42; 450: 0.0505, 17.73; 535: 0.0530, 22.00; 3,102: 0.0580, 158.04; 3,723: 0.0647, 194.08; 4,140: 0.0697, 221.08; 6,063: 0.0792, 355.04; 8,137: 0.0630, 519.12; 12,431: 0.1414, 789.65; 14,354: 0.0735, 1,061.50; 41,444: 0.0765, 3,052.65; Method 3 from 82,898",
        ("married", 24): "0: 0.0380, 0.00; 354: 0.0430, 13.46; 488: 0.0505, 19.21; 579: 0.0530, 23.83; 3,360: 0.0580, 171.21; 4,033: 0.0647, 210.25; 4,485: 0.0697, 239.50; 6,569: 0.0792, 384.63; 8,815: 0.0630, 562.38; 13,467: 0.1414, 855.46; 15,550: 0.0735, 1,149.96; 44,898: 0.0765, 3,307.04; Method 3 from 89,806",
        ("married", 12): "0: 0.0380, 0.00; 708: 0.0430, 26.92; 975: 0.0505, 38.42; 1,158: 0.0530, 47.67; 6,721: 0.0580, 342.42; 8,067: 0.0647, 420.50; 8,971: 0.0697, 479.00; 13,138: 0.0792, 769.25; 17,629: 0.0630, 1,124.75; 26,933: 0.1414, 1,710.92; 31,100: 0.0735, 2,299.92; 89,796: 0.0765, 6,614.08; Method 3 from 179,613",
    },
}

# 19.11.4 New York City Method 2 lines, the same both years and statuses (2026 K14, 2027 K12).
_NYC_TEXT = {
    52: "0: 0.0205, 0.00; 154: 0.0280, 3.15; 167: 0.0325, 3.54; 288: 0.0395, 7.46; 481: 0.0415, 15.06; 1,154: 0.0425, 43.00",
    26: "0: 0.0205, 0.00; 308: 0.0280, 6.31; 334: 0.0325, 7.08; 577: 0.0395, 14.92; 962: 0.0415, 30.12; 2,308: 0.0425, 86.00",
    24: "0: 0.0205, 0.00; 333: 0.0280, 6.83; 362: 0.0325, 7.67; 625: 0.0395, 16.17; 1,042: 0.0415, 32.63; 2,500: 0.0425, 93.17",
    12: "0: 0.0205, 0.00; 667: 0.0280, 13.67; 725: 0.0325, 15.33; 1,250: 0.0395, 32.33; 2,083: 0.0415, 65.25; 5,000: 0.0425, 186.33",
}

# 19.11.5 Yonkers nonresident Method 7, the same both years (2026 K14, 2027 K13).
_YNR_TEXT = {
    52: "0: no tax; 77: 58; 192: 38; 385: 19; 577: 0",
    26: "0: no tax; 154: 115; 385: 77; 769: 38; 1,154: 0",
    24: "0: no tax; 167: 125; 417: 83; 833: 42; 1,250: 0",
    12: "0: no tax; 333: 250; 833: 167; 1,667: 83; 2,500: 0",
}

# 19.11.6 New Jersey (K22 p.24; K23); 2027 carried over from 2026, not published.
_NJ_ALLOWANCE = {52: "19.20", 26: "38.40", 24: "41.60", 12: "83.30"}
_NJ_TEXT = {
    ("A", 52): "0: 0.00 + 1.5%; 385: 5.77 + 2%; 673: 11.54 + 3.9%; 769: 15.29 + 6.1%; 1,442: 56.35 + 7%; 9,615: 628.46 + 9.9%; 19,231: 1,580.38 + 11.8%",
    ("A", 26): "0: 0.00 + 1.5%; 769: 12.00 + 2%; 1,346: 23.00 + 3.9%; 1,538: 31.00 + 6.1%; 2,885: 113.00 + 7%; 19,231: 1,257.00 + 9.9%; 38,462: 3,161.00 + 11.8%",
    ("A", 24): "0: 0.00 + 1.5%; 833: 13.00 + 2%; 1,458: 25.00 + 3.9%; 1,667: 33.00 + 6.1%; 3,125: 122.00 + 7%; 20,833: 1,362.00 + 9.9%; 41,667: 3,424.00 + 11.8%",
    ("A", 12): "0: 0.00 + 1.5%; 1,667: 25.00 + 2%; 2,917: 50.00 + 3.9%; 3,333: 66.00 + 6.1%; 6,250: 244.00 + 7%; 41,667: 2,723.00 + 9.9%; 83,333: 6,848.00 + 11.8%",
    ("B", 52): "0: 0.00 + 1.5%; 385: 5.77 + 2%; 962: 17.31 + 2.7%; 1,346: 27.69 + 3.9%; 1,538: 35.19 + 6.1%; 2,885: 117.31 + 7%; 9,615: 588.46 + 9.9%; 19,231: 1,540.38 + 11.8%",
    ("B", 26): "0: 0.00 + 1.5%; 769: 12.00 + 2%; 1,923: 35.00 + 2.7%; 2,692: 55.00 + 3.9%; 3,077: 70.00 + 6.1%; 5,769: 235.00 + 7%; 19,231: 1,177.00 + 9.9%; 38,462: 3,081.00 + 11.8%",
    ("B", 24): "0: 0.00 + 1.5%; 833: 12.50 + 2%; 2,083: 37.50 + 2.7%; 2,917: 59.99 + 3.9%; 3,333: 76.25 + 6.1%; 6,250: 254.19 + 7%; 20,833: 1,275.00 + 9.9%; 41,667: 3,338.00 + 11.8%",
    ("B", 12): "0: 0.00 + 1.5%; 1,667: 25.00 + 2%; 4,167: 75.00 + 2.7%; 5,833: 120.00 + 3.9%; 6,667: 153.00 + 6.1%; 12,500: 508.00 + 7%; 41,667: 2,550.00 + 9.9%; 83,333: 6,675.00 + 11.8%",
    ("C", 52): "0: 0.00 + 1.5%; 385: 5.77 + 2.3%; 769: 14.62 + 2.8%; 962: 20.00 + 3.5%; 1,154: 26.73 + 5.6%; 2,885: 123.65 + 6.6%; 9,615: 567.88 + 9.9%; 19,231: 1,519.81 + 11.8%",
    ("C", 26): "0: 0.00 + 1.5%; 769: 11.54 + 2.3%; 1,538: 29.23 + 2.8%; 1,923: 40.00 + 3.5%; 2,308: 53.46 + 5.6%; 5,769: 247.31 + 6.6%; 19,231: 1,135.77 + 9.9%; 38,462: 3,039.62 + 11.8%",
    ("C", 24): "0: 0.00 + 1.5%; 833: 12.50 + 2.3%; 1,667: 31.67 + 2.8%; 2,083: 43.33 + 3.5%; 2,500: 57.92 + 5.6%; 6,250: 267.92 + 6.6%; 20,833: 1,230.42 + 9.9%; 41,667: 3,292.92 + 11.8%",
    ("C", 12): "0: 0.00 + 1.5%; 1,667: 25.00 + 2.3%; 3,333: 63.33 + 2.8%; 4,167: 86.67 + 3.5%; 5,000: 115.83 + 5.6%; 12,500: 535.85 + 6.6%; 41,667: 2,460.83 + 9.9%; 83,333: 6,585.83 + 11.8%",
    ("D", 52): "0: 0.00 + 1.5%; 385: 5.77 + 2.7%; 769: 16.15 + 3.4%; 962: 22.69 + 4.3%; 1,154: 30.96 + 5.6%; 2,885: 127.88 + 6.5%; 9,615: 565.38 + 9.9%; 19,231: 1,517.31 + 11.8%",
    ("D", 26): "0: 0.00 + 1.5%; 769: 11.54 + 2.7%; 1,538: 32.31 + 3.4%; 1,923: 45.38 + 4.3%; 2,308: 61.92 + 5.6%; 5,769: 255.77 + 6.5%; 19,231: 1,130.77 + 9.9%; 38,462: 3,034.62 + 11.8%",
    ("D", 24): "0: 0.00 + 1.5%; 833: 12.50 + 2.7%; 1,667: 35.00 + 3.4%; 2,083: 49.17 + 4.3%; 2,500: 67.08 + 5.6%; 6,250: 277.08 + 6.5%; 20,833: 1,225.00 + 9.9%; 41,667: 3,287.50 + 11.8%",
    ("D", 12): "0: 0.00 + 1.5%; 1,667: 25.00 + 2.7%; 3,333: 70.00 + 3.4%; 4,167: 98.33 + 4.3%; 5,000: 134.17 + 5.6%; 12,500: 554.17 + 6.5%; 41,667: 2,450.00 + 9.9%; 83,333: 6,575.00 + 11.8%",
    ("E", 52): "0: 0.00 + 1.5%; 385: 5.77 + 2%; 673: 11.54 + 5.8%; 1,923: 84.04 + 6.5%; 9,615: 584.04 + 9.9%; 19,231: 1,535.96 + 11.8%",
    ("E", 26): "0: 0.00 + 1.5%; 769: 12.00 + 2%; 1,346: 23.00 + 5.8%; 3,846: 168.00 + 6.5%; 19,231: 1,168.00 + 9.9%; 38,462: 3,072.00 + 11.8%",
    ("E", 24): "0: 0.00 + 1.5%; 833: 13.00 + 2%; 1,458: 25.00 + 5.8%; 4,167: 182.00 + 6.5%; 20,833: 1,265.00 + 9.9%; 41,667: 3,328.00 + 11.8%",
    ("E", 12): "0: 0.00 + 1.5%; 1,667: 25.00 + 2%; 2,917: 50.00 + 5.8%; 8,333: 364.00 + 6.5%; 41,667: 2,531.00 + 9.9%; 83,333: 6,656.00 + 11.8%",
}


# 21.3.2 Form W-4 Step 3 as the form prints it, cents (research 37 answer a). Data only: no function here reads it.
# 2026: Q2 (K5) p.1 "Multiply the number of qualifying children under age 17 by $2,200", "other dependents by $500",
# "If your total income will be $200,000 or less ($400,000 or less if married filing jointly)".
# 2027: Q1 (K4) p.2, the draft form, the same words with "by $2,300"; provisional item 24.
_W4_STEP3 = {
    2026: {"perChild": 220000, "perOtherDependent": 50000, "childAgeLimit": 17,
           "incomeLimit": {"joint": 40000000, "single": 20000000, "hoh": 20000000, "separate": 20000000}},
    2027: {"perChild": 230000, "perOtherDependent": 50000, "childAgeLimit": 17,
           "incomeLimit": {"joint": 40000000, "single": 20000000, "hoh": 20000000, "separate": 20000000}},
}


# 21.3.5 Form IT-2104 worksheet figures, cents where money (research 39 2.1). Data only: no function here reads it.
# 2027: H2 (the IT-2104-I web instructions, final); 2026: H3 page 4, the same values.
def _it2104_worksheet():
    return {
        "perSmallCredit": 1,       # H2 "For lines 7, 8, and 9, enter 1 for each credit you expect to claim on your state return."
        "perLargeCredit": 3,       # H2 "For lines 10, 11, and 12, enter 3 for each credit you expect to claim on your state return."
        "nycSchool": 2,            # H2 line 13 "If you expect to be a resident of New York City for any part of the tax year, enter 2."
        "hohOneJob": 2,            # H2 line 15 "Head of household status and only one job: If applicable, enter 2."
        "unit": 100000,            # H2 lines 16 and 23 "Divide ... by $1,000. Drop any fraction"
        # H2 "Standard deduction table": "Married filing jointly $16,050", "Single (cannot be claimed as a dependent)
        # $8,000", "Head of household $11,200", "Married filing separate returns $8,000"
        "stdDeductionTable": {"joint": 1605000, "single": 800000, "hoh": 1120000, "separate": 800000},
        "nonwageThreshold": 100000,  # H2 "If you have more than $1,000 of income from sources other than wages"
        "nonwageUnit": 100000,       # H2 "by one for each $1,000 of nonwage income"
        "copyAbove": 14,             # H2 "If you claim more than 14 allowances, your employer must send a copy ..."
    }


# 21.3.5 Form NJ-W4 wage chart (H4 page 1, Instruction A, "WAGE CHART"; research 39 5.1). Data only. 2026: H4, the 1-21
# form in force; 2027: carried over (no newer NJ-W4), provisional item 25. Bands in cents, both ends included; the
# printed "0 / 10,000", "10,001 / 20,000", ... "80,001 / 90,000", "OVER 90,000".
def _nj_wage_chart():
    bands = [[0, 1000000]] + [[k * 1000000 + 100, (k + 1) * 1000000] for k in range(1, 9)] + [[9000001, None]]
    cells = ["BBBBBBBBBB", "BBBBCCCCCC", "BBBAADDDDD", "BBAAAAAEEE", "BCAAAAAEEE",
             "BCDAAAEEEE", "BCDAAEEEEE", "BCDEEEEEEE", "BCDEEEEEEE", "BCDEEEEEEE"]
    return {"bands": bands, "cells": cells}


def _paycheck_params(year):
    nys = {k: _ny_table(t) for k, t in _NYS_TEXT[year].items()}
    return {
        # 19.11 fed.line1g: K3 p.10 (2026), K1 p.10 (2027), the same
        "fed": {"line1g": {"joint": 1290000, "single": 860000, "hoh": 860000},
                "tables": {k: _fed_table(t) for k, t in _FED_TEXT[year].items()},
                "w4Step3": _W4_STEP3[year]},
        "nys": {
            # 19.11.2 Tables B and C, the same 2026 (K14) and 2027 (K11)
            "tableB": {("single", 52): 14230, ("married", 52): 15290, ("single", 26): 28460, ("married", 26): 30580,
                       ("single", 24): 30835, ("married", 24): 33125, ("single", 12): 61670, ("married", 12): 66250},
            "tableC": {52: 1925, 26: 3850, 24: 4165, 12: 8330},
            "method2": {k: v[0] for k, v in nys.items()},
            "method3Start": {k: v[1] for k, v in nys.items()},
            # K14 p.22 (2026), K11 (2027): single 1,077,550, married 2,155,350; rates .1045, .1110, .1170
            "method3Threshold": {"single": 107755000, "married": 215535000},
            "method3Rates": {"single": [(107755000, 1045), (500000000, 1110), (2500000000, 1170)],
                             "married": [(215535000, 1045), (500000000, 1110), (2500000000, 1170)]},
        },
        "nyc": {
            "tableB": {("single", 52): 9615, ("married", 52): 10575, ("single", 26): 19230, ("married", 26): 21150,
                       ("single", 24): 20835, ("married", 24): 22915, ("single", 12): 41670, ("married", 12): 45830},
            "tableC": {52: 1925, 26: 3850, 24: 4165, 12: 8330},
            "method2": {n: _ny_table(t)[0] for n, t in _NYC_TEXT.items()},
        },
        "yonkers": {"residentRate": 1675,            # ten-thousandths, K14 / K13
                    "nonresidentRate": 5,            # thousandths, K14 / K13
                    "nonresidentLines": {n: _yonkers_nr_table(t) for n, t in _YNR_TEXT.items()}},
        "nj": {"allowance": {n: _cents(v) for n, v in _NJ_ALLOWANCE.items()},
               "rates": {k: _nj_table(t) for k, t in _NJ_TEXT.items()},
               "wageChart": _nj_wage_chart()},
        "ny": {"it2104Worksheet": _it2104_worksheet()},
    }


for _y in (2026, 2027):
    PARAMS[_y]["paycheck"] = _paycheck_params(_y)


def _last_at_most(rows, x):
    """The last row whose lower edge (row[0]) is at most x (19.2 row choice, federal and New York)."""
    pick = rows[0]
    for row in rows:
        if row[0] <= x:
            pick = row
    return pick


def paycheck_wage_base(g, k=0, h=0, f=0, s=0, d=0):
    """19.3: withholding wages per tax from gross g and pre-tax deductions (cents).
    Returns {"fed", "ny", "nj"}; New York State, City and Yonkers use "ny" (= federal)."""
    fed = max(0, g - k - h - f - s - d)
    return {"fed": fed, "ny": fed, "nj": max(0, g - k)}


def per_paycheck(a, n):
    """19.3: a yearly amount a (cents) spread over N paychecks."""
    return round_half_up(a, n)


def fed_paycheck(year, w, n, status, box=False, step3=0, step4a=0, step4b=0, step4c=0, round_to_dollar=False):
    """19.4 Pub 15-T Worksheet 1A, cents."""
    p = PARAMS[year]["paycheck"]["fed"]
    line1e = w * n + step4a
    line1g = 0 if box else p["line1g"][status]
    line1i = max(0, line1e - (step4b + line1g))
    a, c, r = _last_at_most(p["tables"][(status, bool(box))], line1i)
    g = c * 100 + (line1i - a) * r
    x = max(0, g - step3 * 100) + step4c * 100 * n
    if round_to_dollar:
        return round_half_up(x, 10000 * n) * 100
    return round_half_up(x, 100 * n)


def _ny_method2(lines, net):
    edge, r, e = _last_at_most(lines, net)
    return e + round_half_up((net - edge) * r, 10000)


def _nys_base(p, year, w, n, status, allowances, ny_percent, table_b=None):
    """table_b: the status whose Table B step 2 uses (spec 20.5.1 "higherSingle" reading); default `status`."""
    v = round_half_up(w * ny_percent, 10000)
    net = v - (p["tableB"][(table_b or status, n)] + allowances * p["tableC"][n])
    if net <= 0:
        return 0
    t = p["method3Threshold"][status]
    if net >= p["method3Start"][(status, n)] or net * n >= t:
        a = max(net * n, t)
        _, r = _last_at_most(p["method3Rates"][status], a)
        return round_half_up(a * r, 10000 * n)
    return _ny_method2(p["method2"][(status, n)], net)


def nys_paycheck(year, w, n, status, allowances=0, line3=0, ny_percent=10000, table_b=None):
    """19.5 NYS-50-T Methods 2 and 3. Returns {"base", "total"} in cents."""
    base = _nys_base(PARAMS[year]["paycheck"]["nys"], year, w, n, status, allowances, ny_percent, table_b)
    return {"base": base, "total": base + line3}


def nyc_paycheck(year, w, n, status, allowances=0, line4=0, table_b=None):
    """19.6 New York City Method 2. Returns {"base", "total"}."""
    p = PARAMS[year]["paycheck"]["nyc"]
    net = w - (p["tableB"][(table_b or status, n)] + allowances * p["tableC"][n])
    base = 0 if net <= 0 else _ny_method2(p["method2"][n], net)
    return {"base": base, "total": base + line4}


def yonkers_resident_paycheck(year, w, n, status, allowances=0, line5=0, table_b=None):
    """19.7: 16.75% of the state amount rounded to the cent. Returns {"stateBase", "base", "total"}."""
    state_base = nys_paycheck(year, w, n, status, allowances, 0, 10000, table_b)["base"]
    base = round_half_up(state_base * PARAMS[year]["paycheck"]["yonkers"]["residentRate"], 10000)
    return {"stateBase": state_base, "base": base, "total": base + line5}


def yonkers_nonresident_paycheck(w, n, yonkers_percent=10000, year=2027):
    """19.8 Method 7. The same in 2026 and 2027; `year` only picks the PARAMS group."""
    y = PARAMS[year]["paycheck"]["yonkers"]
    v = round_half_up(w * yonkers_percent, 10000)
    _, e = _last_at_most(y["nonresidentLines"][n], v)
    if e is None:
        return 0
    return round_half_up((v - e) * y["nonresidentRate"], 1000)


def nj_paycheck(w, n, rate, allowances=0, line5=0, year=2027):
    """19.9 NJ-WT percentage method. Returns {"base", "total"}; `year` only picks the PARAMS group."""
    p = PARAMS[year]["paycheck"]["nj"]
    x = w - allowances * p["allowance"][n]
    base = 0
    if x > 0:
        pick = None
        for row in p["rates"][(rate, n)]:
            if row[0] < x:                     # "Over": strictly below x
                pick = row
        o, e, r = pick
        base = e + round_half_up((x - o) * r, 1000)
    return {"base": base, "total": base + line5}


def nj_at_new_york_employer(nj_base, nys_base, nys_total):
    """19.10: New Jersey tax a New York employer takes out for a New Jersey resident working only in New York."""
    if nys_base >= nj_base:
        return 0
    return max(0, nj_base - nys_total)


# ---------------------------------------------------------------------------
# Spec 20: plan for next year, simple view. Integer cents until 20.5.2 `projected`, whole dollars after.
# Runs once on the finished result (20.4), reads only the cleaned people, the raw nextYear objects,
# the raw withholdingPlan and the return values of 16.7.1. Never changes any other output (20.10 NY2).
# ---------------------------------------------------------------------------
NP_TABLE_N = {12: 12, 24: 24, 26: 26, 27: 26, 52: 52, 53: 52}       # 20.2.2
NP_LINE = {"fed": "W4_STEP4C", "ny": "IT2104_LINE3", "nyc": "IT2104_LINE4", "yonkers": "IT2104_LINE5",
           "nj": "NJW4_LINE5"}                                     # 20.6 FieldNext.line
NP_LINE_VALUE = {"fed": ("w4", "step4c"), "ny": ("it2104", "line3"), "nyc": ("it2104", "line4"),
                 "yonkers": ("it2104", "line5"), "nj": ("njw4", "line5")}   # 20.5.2 c_i
NP_FORM_MONEY = {"w4": ("step3", "step4a", "step4b", "step4c"), "it2104": ("line3", "line4", "line5"),
                 "njw4": ("line5",)}
NP_FORM_COUNT = {"it2104": ("line1", "line2"), "njw4": ("line4",)}
NP_CHOICES = {("w4", "status"): ("single", "joint", "hoh"), ("it2104", "status"): ("single", "married", "higherSingle"),
              ("njw4", "rate"): ("A", "B", "C", "D", "E")}


def _np_whole(v):
    return _wh_number(v) and D(str(v)) == D(str(v)).to_integral_value()


def _np_cents_of(x):
    """A cleaned yearly amount (Decimal dollars) in whole cents."""
    return int(rhu(D(str(x)), 2) * 100)


def _np_clean(tag, ny, warn):
    """20.4.1 for one person whose nextYear is a JSON object (ny); None gives the all-blank person, no warnings."""
    ny = ny if isinstance(ny, dict) else {}
    out = {"prior_salary": None, "prior": {j: None for j in WH_TAXES}, "paychecks": None}

    def prior_money(v, path):
        if _wh_blank(v):
            return None
        if not _wh_number(v):
            warn("%s next-year %s is not a number; left blank." % (tag, path))
            return None
        if D(str(v)) < 0:
            warn("%s next-year %s was negative; set to 0." % (tag, path))
            return 0
        return _wh_cents(v)

    out["prior_salary"] = prior_money(ny.get("priorSalary"), "priorSalary")
    pw = ny.get("priorWithheld")
    for j in WH_TAXES:
        out["prior"][j] = prior_money(_wh_sub(pw, j), "priorWithheld." + j)
    v = ny.get("paychecks")
    if not _wh_blank(v):
        if _np_whole(v) and 1 <= D(str(v)) <= 366:
            out["paychecks"] = int(D(str(v)))
        else:
            warn("%s next-year paychecks must be a whole number from 1 to 366; left blank." % tag)
    forms = {}
    for grp in ("w4", "it2104", "njw4"):
        g = ny.get(grp)
        f = {"invalid": False, "chosen": set()}      # chosen: choice keys that are not blank (Simple plan 15)

        def bad(key, f=f, grp=grp):
            f["invalid"] = True
            warn("%s next-year %s.%s is not valid; that form is not used." % (tag, grp, key))

        for key in NP_FORM_MONEY[grp]:
            v = _wh_sub(g, key)
            f[key] = 0
            if _wh_blank(v):
                continue
            if _wh_number(v) and D(str(v)) >= 0:
                f[key] = _wh_cents(v)
            else:
                bad(key)
        for key in NP_FORM_COUNT.get(grp, ()):
            v = _wh_sub(g, key)
            f[key] = 0
            if _wh_blank(v):
                continue
            if _np_whole(v) and D(str(v)) >= 0:
                f[key] = int(D(str(v)))
            else:
                bad(key)
        for (fg, key), allowed in NP_CHOICES.items():
            if fg != grp:
                continue
            v = _wh_sub(g, key)
            f[key] = None
            if _wh_blank(v):
                continue
            f["chosen"].add(key)
            if isinstance(v, str) and v in allowed:
                f[key] = v
            else:
                bad(key)
        if grp == "it2104":
            for key in ("nyPercent", "yonkersPercent"):
                v = _wh_sub(g, key)
                f[key] = 10000
                if _wh_blank(v):
                    continue
                if _wh_number(v) and 0 <= D(str(v)) <= 100:
                    f[key] = int(rhu(D(str(v)), 2) * 100)
                else:
                    bad(key)
        if grp == "njw4":
            v = _wh_sub(g, "filingBox")
            f["filingBox"] = None
            if not _wh_blank(v):
                f["chosen"].add("filingBox")
                if _np_whole(v) and 1 <= D(str(v)) <= 5:
                    f["filingBox"] = int(D(str(v)))
                else:
                    bad("filingBox")
        if grp == "w4":
            v = _wh_sub(g, "step2")
            f["step2"] = False
            if _wh_blank(v) or v is False:
                pass
            elif v is True:
                f["step2"] = True
            else:
                bad("step2")
        forms[grp] = f
    v = ny.get("otherStateTax")
    forms["other"] = {"invalid": False, "value": None, "chosen": not _wh_blank(v)}
    if not _wh_blank(v):
        if isinstance(v, str) and v in ("no", "yes"):
            forms["other"]["value"] = v
        else:
            forms["other"]["invalid"] = True
            warn("%s next-year otherStateTax is not valid; that form is not used." % tag)
    out["forms"] = forms
    return out


def _np_split(D_, E, a):
    """16.7.4 with the weights of 20.5.3: salary in cents of X' (next year's pay), or a from extraShareA."""
    if len(E) == 1:
        return {E[0]["i"]: D_}
    if a is None:
        w = [E[0]["S"], E[1]["S"]]
        if w[0] == 0 and w[1] == 0:
            w = [1, 1]
    else:
        w = [a, 10000 - a]
    W_ = w[0] + w[1]
    small = 0 if w[0] <= w[1] else 1
    d_small = (2 * D_ * w[small] + W_) // (2 * W_)
    return {E[small]["i"]: d_small, E[1 - small]["i"]: D_ - d_small}


def _np_wages(p):
    """20.5.1: per-paycheck wage bases over P_i paychecks."""
    P = p["P"]
    g = round_half_up(p["S"], P)
    k, h, f, s, d = (round_half_up(p[x], P) for x in ("k", "h", "f", "s", "d"))
    return {"fed": max(0, g - k - h - f - s - d), "nj": max(0, g - k), "hfsd": h + f + s + d}


def _np_form_for(p, home, j):
    """20.4.3 check 3: (form key, missing?) for an R/O person and tax j. Only a blank choice is missing;
    a present but invalid choice is chosen (Simple plan 15) and fails check 5 instead."""
    req, opt, _ = _wh_roles(p, home, j)
    F = p["forms"]
    if opt:
        return "other", not F["other"]["chosen"]
    if j == "fed":
        return "w4", "status" not in F["w4"]["chosen"]
    if j in ("ny", "nyc", "yonkers"):
        return "it2104", "status" not in F["it2104"]["chosen"]
    return "njw4", not ({"rate", "filingBox"} & F["njw4"]["chosen"])


def _np_exact_block(year, home, j, ro):
    """20.4.3 (Simple plan 16): person first, in spouse order; for each, checks 1 to 7 in table order; the first
    person failing any check gives the spouse and that person's first failing check."""
    for p in ro:
        i = p["i"]
        if "paycheck" not in PARAMS[year]:
            return "NO_TABLES", None
        if p["P"] is None:
            return "PAYCHECKS_MISSING", i
        form, missing = _np_form_for(p, home, j)
        if missing:
            return "FORMS_MISSING", i
        if p["P"] not in NP_TABLE_N:
            return "PAYCHECKS_NOT_COVERED", i
        if p["forms"][form]["invalid"]:
            return "FORM_ENTRY_INVALID", i
        req, opt, _ = _wh_roles(p, home, j)
        if opt and p["forms"]["other"]["value"] == "yes":
            return "OTHER_STATE_TAX_TAKEN_OUT", i
        if j == "yonkers" and p["ykw"]:
            N = NP_TABLE_N[p["P"]]
            v = round_half_up(_np_wages(p)["fed"] * p["forms"]["it2104"]["yonkersPercent"], 10000)
            if v < PARAMS[year]["paycheck"]["yonkers"]["nonresidentLines"][N][-1][0]:
                return "YONKERS_LOW_PAY", i
    return None, None


def _np_readings(year, home, j, p, line=None):
    """20.5.1: the readings (cents per paycheck) for an R/O person on the exact route. line, when given, replaces
    the person's change line for j (NP_LINE_VALUE) in cents: x_ij(v) of 20.5.1, by calling section 19 again."""
    req, opt, _ = _wh_roles(p, home, j)
    if opt:
        return [0]
    N = NP_TABLE_N[p["P"]]
    wg = _np_wages(p)
    w = wg["fed"]
    if line is not None:
        grp, key = NP_LINE_VALUE[j]
        p = dict(p, forms=dict(p["forms"], **{grp: dict(p["forms"][grp], **{key: line})}))
    if j == "fed":
        f = p["forms"]["w4"]
        args = (year, w, N, f["status"], f["step2"], f["step3"], f["step4a"], f["step4b"], f["step4c"])
        return [fed_paycheck(*args, round_to_dollar=False), fed_paycheck(*args, round_to_dollar=True)]
    if j == "nj":
        f = p["forms"]["njw4"]
        rt = f["rate"] or ("A" if f["filingBox"] in (1, 3) else "B")
        r = [nj_paycheck(wg["nj"], N, rt, f["line4"], f["line5"], year=year)["total"]]
        if wg["hfsd"] > 0:
            r.append(nj_paycheck(max(0, wg["nj"] - wg["hfsd"]), N, rt, f["line4"], f["line5"], year=year)["total"])
        return r
    f = p["forms"]["it2104"]
    st = "married" if f["status"] == "married" else "single"
    tbs = [None, "married"] if f["status"] == "higherSingle" else [None]
    if j == "ny":
        pct = f["nyPercent"] if home == "NJ" else 10000
        return [nys_paycheck(year, w, N, st, f["line1"], f["line3"], pct, tb)["total"] for tb in tbs]
    if j == "nyc":
        return [nyc_paycheck(year, w, N, st, f["line2"], f["line4"], tb)["total"] for tb in tbs]
    if p["ykw"]:
        return [yonkers_nonresident_paycheck(w, N, f["yonkersPercent"], year=year)]
    return [yonkers_resident_paycheck(year, w, N, st, f["line1"], f["line5"], tb)["total"] for tb in tbs]


def _np_tax(year, home, j, ppl, T, prior, a, xs, es):
    """One TaxNext (20.4.3 to 20.5.5). xs[(i, j)] = x_ij and es[(i, j)] = e_i are filled for 20.5.8."""
    W = WITHHOLDING[year]
    working = [p for p in ppl if p["working"]]
    field = {p["i"]: {"spouse": p["i"], "line": "NONE", "share": 0,
                      "paychecks": p["P"] if p["working"] and p["P"] is not None else 0,
                      "add": 0, "current": None, "write": None} for p in ppl}
    t = {"status": None, "reason": "NONE", "route": "NONE", "exactBlockedBy": None, "exactBlockedSpouse": None,
         "simpleBlockedBy": None, "tax": T, "projected": None, "balance": None, "balanceAfter": None, "tolerance": 0,
         "readingGap": 0, "directPayment": 0, "dueDate": None}

    def done():
        t["people"] = [field[p["i"]] for p in ppl]
        return t

    ro = [p for p in working if any(_wh_roles(p, home, j)[:2])]
    if not ro and T == 0:                                # NOT_APPLICABLE: every number 0
        for fl in field.values():
            fl["paychecks"] = 0
        t["status"] = "NOT_APPLICABLE"
        return done()
    code, sp = _np_exact_block(year, home, j, ro)
    simple = "PAY_CHANGED" if any(p["changed"] for p in ppl) else ("PRIOR_WITHHELD_BLANK" if prior is None else None)
    t.update(exactBlockedBy=code, exactBlockedSpouse=sp, simpleBlockedBy=simple)
    if code is None:
        t["route"] = "EXACT"
        C, gaps = 0, 0
        for p in ro:
            r = _np_readings(year, home, j, p)
            xs[(p["i"], j)] = min(r)
            C += min(r) * p["P"]
            gaps += (max(r) - min(r)) * p["P"]
        t["readingGap"] = -(-gaps // 100)
    elif simple is None:
        t["route"] = "SIMPLE"
        C = prior
    else:
        t["status"] = "NO_PLAN"
        return done()
    exact = t["route"] == "EXACT"
    projected = (C + 50) // 100
    bal = T - projected
    t.update(projected=projected, balance=bal)
    E = [p for p in working if _wh_roles(p, home, j)[2] is not None]
    t["tolerance"] = sum(p["P"] - 1 for p in E if p["P"] is not None)
    grp, key = NP_LINE_VALUE[j]
    c = {p["i"]: p["forms"][grp][key] for p in E}
    if bal > 0:
        if not E:
            if j == "yonkers" and any(p["ykw"] for p in working):
                reason = "ASK_EMPLOYER_YONKERS"
            elif any(_wh_roles(p, home, j)[1] for p in working):
                reason = "OUT_OF_STATE_EMPLOYER"
            else:
                reason = "NO_JOB_FOR_TAX"
            t.update(status="PAY_DIRECTLY", reason=reason, directPayment=bal, dueDate=W[WH_DUE_KEY[j]], balanceAfter=0)
        elif any(p["P"] is None for p in E):
            t["status"] = "NEED_PAYCHECKS"
        else:
            s = _np_split(bal, E, a)
            total = 0
            for p in E:
                fl = field[p["i"]]
                fl["share"] = s[p["i"]]
                e = (s[p["i"]] + p["P"] - 1) // p["P"] if s[p["i"]] > 0 else 0
                es[(p["i"], j)] = e
                total += e * p["P"]
                if e > 0:
                    fl["line"] = NP_LINE[j]
                    if exact:
                        fl.update(current=c[p["i"]], write=c[p["i"]] + 100 * e)
                    else:
                        fl["add"] = e
            t.update(status="INCREASE", balanceAfter=bal - total)
    elif bal < 0:
        if not exact:
            t.update(status="OVER_WITHHELD", reason="SIMPLE_VIEW", balanceAfter=bal)
        else:
            E2 = [p for p in E if c[p["i"]] > 0]
            if not E2:
                t.update(status="OVER_WITHHELD", reason="NO_EXTRA_ON_FORM", balanceAfter=bal)
            else:
                x = _np_split(-bal, E2, a)                 # 20.5.4 step 1
                cut, drop = {}, {}
                for p in E2:
                    i = p["i"]
                    field[i]["share"] = x[i]
                    cut[i] = min(c[i], 100 * (x[i] // p["P"]))
                    # step 2: the drop per paycheck by calling section 19 again with the new line, never c - cut
                    drop[i] = min(_np_readings(year, home, j, p)) - min(_np_readings(year, home, j, p, c[i] - cut[i]))
                    if drop[i] == 0:
                        cut[i] = 0
                C2 = C - sum(drop[p["i"]] * p["P"] for p in E2)            # step 3, 0 or more
                after = T - (C2 + 50) // 100                                # step 4
                if after == bal:
                    t.update(status="OVER_WITHHELD", reason="UNDER_A_DOLLAR", balanceAfter=bal)
                else:
                    for p in E2:
                        if cut[p["i"]] > 0:
                            field[p["i"]].update(line=NP_LINE[j], current=c[p["i"]], write=c[p["i"]] - cut[p["i"]])
                    t.update(status="DECREASE", balanceAfter=after)
    else:
        t.update(status="BALANCED", balanceAfter=0)
    return done()


# ---------------------------------------------------------------------------
# Spec 22: New York State tax as a fixed percent of pay. Exact integers: p in millionths of pay, amounts in cents.
# ---------------------------------------------------------------------------
NF_MILLION = 1000000


def _nf_decimals(v):
    """22.3: digits after the point in the shortest decimal string of a number (repr gives the shortest for floats)."""
    t = D(str(v))
    if t == 0:
        return 0
    return max(0, -t.normalize().as_tuple().exponent)


def _nf_clean(tag, nf, warn):
    """22.3 for one person whose option is on. Returns the cleaned entries; percent / decimals None when blank or invalid."""
    out = {"p": None, "p_blank": False, "p_invalid": False, "d": None, "d_invalid": False, "W_own": None, "A0": 0}
    v = nf.get("percent")
    count = 0
    if _wh_blank(v):
        out["p_blank"] = True
    elif _wh_number(v) and 0 <= D(str(v)) <= 100 and _nf_decimals(v) <= 4:
        count = _nf_decimals(v)
        out["p"] = int(D(str(v)) * 10000)
    else:
        out["p_invalid"] = True
        warn("%s next-year nyFlat.percent is not valid; that form is not used." % tag)
    v = nf.get("percentDecimals")
    if _wh_blank(v):
        out["d"] = 1 if out["p_blank"] else count        # Flat percent 8: a blank percent steps by 0.1%
    elif _np_whole(v) and count <= D(str(v)) <= 4:
        out["d"] = int(D(str(v)))
    else:
        out["d_invalid"] = True
        warn("%s next-year nyFlat.percentDecimals is not valid; that form is not used." % tag)

    def prior_money(v, path):
        if _wh_blank(v):
            return None
        if not _wh_number(v):
            warn("%s next-year %s is not a number; left blank." % (tag, path))
            return None
        if D(str(v)) < 0:
            warn("%s next-year %s was negative; set to 0." % (tag, path))
            return 0
        return _wh_cents(v)

    out["W_own"] = prior_money(nf.get("priorWithheld"), "nyFlat.priorWithheld")
    a0 = prior_money(nf.get("priorPreTax"), "nyFlat.priorPreTax")
    out["A0"] = 0 if a0 is None else a0
    return out


def nf_amount(q, base):
    """22.4.3 F(q) = roundHalfUp(q x B', 1,000,000) cents."""
    return (2 * q * base + NF_MILLION) // (2 * NF_MILLION)


def nf_percent_for(G, step, base):
    """22.5.3 step 4: the smallest whole multiple k of the step with F(k x step) >= G (k = 0 when G <= 0)."""
    if G <= 0:
        return 0
    num, den = (2 * G - 1) * NF_MILLION, 2 * step * base
    return -(-num // den) * step


def _np_flat_tax(year, home, ppl, T, prior, a, xs):
    """22.5: the `ny` TaxNext of a return with at least one flat person (ppl in spouse order)."""
    flat = [p for p in ppl if p["flat"] is not None]
    table = [p for p in ppl if p["flat"] is None]
    field = {p["i"]: {"spouse": p["i"], "line": "NONE", "share": 0,
                      "paychecks": p["P"] if p["working"] and p["P"] is not None else 0,
                      "add": 0, "current": None, "write": None} for p in ppl}
    t = {"status": None, "reason": "NONE", "route": "NONE", "exactBlockedBy": None, "exactBlockedSpouse": None,
         "simpleBlockedBy": None, "flatBlockedBy": None, "flatBlockedSpouse": None, "tax": T, "projected": None,
         "balance": None, "balanceAfter": None, "tolerance": 0, "readingGap": 0, "directPayment": 0, "dueDate": None}
    # 22.4: per flat person, W, the base (own base 22.4.2 or pay base 22.4.3) and N (22.4.4)
    ro_all = [p for p in ppl if p["working"] and any(_wh_roles(p, home, "ny")[:2])]
    st = {}
    for p in flat:
        c = p["flat"]
        W = c["W_own"]
        if W is None and prior is not None and [q["i"] for q in ro_all] == [p["i"]]:
            W = prior                                     # 22.4.1 rule 2
        pp = c["p"]
        blank = c["p_blank"]
        step = 10 ** (4 - c["d"]) if c["d"] is not None else None
        S, S2 = p["prior_salary"], p["S"]
        w = max(0, S - c["A0"]) if S is not None else None
        w2 = max(0, S2 - p["k"] - p["h"] - p["f"] - p["s"] - p["d"])
        own = not blank and W is not None              # 22.4.2 own base; every other flat person has the pay base
        prior_base = base = None
        gap = 0
        if own:
            if pp is not None and pp > 0:
                prior_base = W * NF_MILLION // pp
                if S is not None:
                    rd = []
                    if S > 0:
                        rd.append(W * NF_MILLION * S2 // (pp * S))
                    if w > 0:
                        rd.append(W * NF_MILLION * w2 // (pp * w))
                    if rd:
                        base, gap = min(rd), max(rd) - min(rd)
        else:
            base = w2                                     # 22.4.3
        # 22.4.4: nowKnown (independent of route and blocking)
        if not blank:
            known = True
        else:
            known = W is not None and S is not None and w > 0
        if c["p_invalid"] or c["d_invalid"]:
            code = "FLAT_ENTRY_INVALID"                   # check 2
        elif own and (pp == 0 or W == 0 or S is None or base is None or base == 0):
            code = "FLAT_BASE_UNKNOWN"                    # check 4, own base
        elif not own and base == 0:
            code = "FLAT_BASE_UNKNOWN"                    # check 4, pay base
        else:
            code = None
        N = None
        if code is None:
            if not blank:
                N = nf_amount(pp, base)
            elif known:
                N = W * w2 // w
            else:
                N = 0
        st[p["i"]] = {"W": W, "p": pp, "blank": blank, "step": step, "priorBase": prior_base, "base": base,
                      "gap": gap, "code": code, "known": known, "N": N}
    # 22.5.1: the table part by 20.4.3 over the table R/O people only
    ro = [p for p in table if p["working"] and any(_wh_roles(p, home, "ny")[:2])]
    if ro:
        code, sp = _np_exact_block(year, home, "ny", ro)
        simple = "PAY_CHANGED" if any(p["changed"] for p in table) else ("PRIOR_WITHHELD_BLANK" if prior is None else None)
        t.update(exactBlockedBy=code, exactBlockedSpouse=sp, simpleBlockedBy=simple)
        table_route = "EXACT" if code is None else "SIMPLE" if simple is None else "NONE"
    else:
        table_route = "FLAT"
    blank_return = any(st[p["i"]]["blank"] for p in flat)

    def no_plan():
        t["status"] = "NO_PLAN"
        t["route"] = "NONE"
        for fl in field.values():                        # 22.6: share 0 on NO_PLAN, split or not
            fl["share"] = 0
        return finish(blocked=True)

    def finish(blocked=False):
        for p in flat:
            s = st[p["i"]]
            obj = {"percentNow": s["p"], "decimals": p["flat"]["d"], "step": s["step"], "priorWithheld": s["W"],
                   "priorBase": s["priorBase"], "base": s["base"], "baseGap": 0 if blocked else s["gap"],
                   "nowKnown": s["known"], "takenOutNow": None, "target": None, "percentWrite": None,
                   "takenOutAfter": None}
            if not blocked:
                now = s["N"] if s["known"] else None
                obj["takenOutNow"] = now
                obj["target"] = s.get("G")
                obj["percentWrite"] = s.get("write")
                obj["takenOutAfter"] = nf_amount(s["write"], s["base"]) if s.get("write") is not None else now
            field[p["i"]]["flat"] = obj
            if obj["percentWrite"] is not None:
                field[p["i"]]["line"] = "NY_FLAT_PERCENT"
        t["people"] = [field[p["i"]] for p in ppl]
        return t

    for p in flat:                                       # checks 2 and 4, person first
        if st[p["i"]]["code"] is not None:
            t.update(flatBlockedBy=st[p["i"]]["code"], flatBlockedSpouse=p["i"])
            return no_plan()
    if table_route == "SIMPLE":
        for p in flat:                                   # check 5a
            if st[p["i"]]["W"] is None:
                t.update(flatBlockedBy="FLAT_WITHHELD_NEEDED", flatBlockedSpouse=p["i"])
                return no_plan()
        W_sum = sum(st[p["i"]]["W"] for p in flat)
        if W_sum > prior:                                # check 5
            t["flatBlockedBy"] = "FLAT_WITHHELD_ABOVE_TOTAL"
            return no_plan()
    if table_route == "NONE":
        return no_plan()
    t["route"] = table_route
    # 22.5.2
    if table_route == "EXACT":
        C_table, gaps = 0, 0
        for p in ro:
            r = _np_readings(year, home, "ny", p)
            xs[(p["i"], "ny")] = min(r)
            C_table += min(r) * p["P"]
            gaps += (max(r) - min(r)) * p["P"]
        t["readingGap"] = -(-gaps // 100)
    elif table_route == "SIMPLE":
        C_table = prior - sum(st[p["i"]]["W"] for p in flat)
    else:
        C_table = 0
    C = C_table + sum(st[p["i"]]["N"] for p in flat)
    projected = (C + 50) // 100
    bal = T - projected
    t.update(projected=projected, balance=bal)
    one_steps = sum(-(-st[p["i"]]["step"] * st[p["i"]]["base"] // NF_MILLION) for p in flat)
    t["tolerance"] = -(-one_steps // 100)
    # 22.5.3
    if bal == 0 and not blank_return:                    # step 1
        t.update(status="BALANCED", balanceAfter=0)
        return finish()
    if bal == 0:                                         # step 2
        shares = {p["i"]: 0 for p in flat}
    elif len(flat) == 1:
        shares = {flat[0]["i"]: bal}
    else:
        mag = _np_split(abs(bal), flat, a)
        shares = {i: (v if bal > 0 else -v) for i, v in mag.items()}
    q = {}
    for p in flat:                                       # steps 3 and 4
        s = st[p["i"]]
        field[p["i"]]["share"] = shares[p["i"]]
        s["G"] = s["N"] + 100 * shares[p["i"]]
        q[p["i"]] = nf_percent_for(s["G"], s["step"], s["base"])
    for p in flat:                                       # check 6
        if q[p["i"]] > NF_MILLION:
            t.update(flatBlockedBy="FLAT_ABOVE_ALL_PAY", flatBlockedSpouse=p["i"], projected=None, balance=None,
                     tolerance=0, readingGap=0)
            return no_plan()
    C_q = C_table + sum(nf_amount(q[p["i"]], st[p["i"]]["base"]) for p in flat)   # step 5
    a_q = T - (C_q + 50) // 100
    if bal > 0:                                          # step 6a
        t.update(status="INCREASE", balanceAfter=a_q)
    elif bal < 0 and a_q > bal:                          # step 6b
        t.update(status="DECREASE", balanceAfter=a_q)
    elif not blank_return:                               # step 6c
        t.update(status="OVER_WITHHELD", reason="UNDER_A_STEP", balanceAfter=bal)
        return finish()
    else:                                                # step 6d
        C_k = C_table + sum(st[p["i"]]["N"] if not st[p["i"]]["blank"] else nf_amount(q[p["i"]], st[p["i"]]["base"])
                            for p in flat)
        after = T - (C_k + 50) // 100
        if after == 0:
            t.update(status="BALANCED", balanceAfter=0)
        else:
            t.update(status="OVER_WITHHELD", reason="UNDER_A_STEP", balanceAfter=after)
        for p in flat:
            if st[p["i"]]["blank"]:
                st[p["i"]]["write"] = q[p["i"]]
        return finish()
    for p in flat:                                       # step 7
        if st[p["i"]]["blank"] or q[p["i"]] != st[p["i"]]["p"]:
            st[p["i"]]["write"] = q[p["i"]]
    return finish()


def plan_next_year(year, status, home, people, withholding_plan, return_values):
    """Spec 20.11 stage: year, filing status, home, the cleaned people (two entries: workState, salary,
    yonkersWorker, k401, healthPremiums, healthFsa, hsa, dcfsa as yearly dollars, and the raw nextYear),
    the raw withholdingPlan and per return the values dict. Returns nextYearPlan, or None when not requested."""
    groups = [[0], [1]] if status == "separate" else [[0]] if status in ("single", "hoh") else [[0, 1]]
    on_returns = [i for g in groups for i in g]
    if not any(isinstance(people[i].get("nextYear"), dict) for i in on_returns):
        return None
    warnings = []

    def warn(s):
        if s not in warnings:
            warnings.append(s)

    P = {}
    for i in on_returns:
        q = people[i]
        ws = q["workState"]
        ny = q.get("nextYear")
        p = {"i": i, "ws": ws, "working": ws in ("NY", "NJ"),
             "ykw": bool(q.get("yonkersWorker")) and ws == "NY" and home != "Yonkers",
             "S": _np_cents_of(q.get("salary") or 0), "has": isinstance(ny, dict)}
        for k, src in (("k", "k401"), ("h", "healthPremiums"), ("f", "healthFsa"), ("s", "hsa"), ("d", "dcfsa")):
            p[k] = _np_cents_of(q.get(src) or 0)
        p.update(_np_clean(SPOUSE_TAGS[i], ny if p["has"] else None, warn))
        p["P"] = p["paychecks"]
        p["changed"] = not (ws == "none" or (p["has"] and p["prior_salary"] is not None and p["prior_salary"] == p["S"]))
        nf = ny.get("nyFlat") if p["has"] and ws == "NY" else None       # 22.2: read only for a New York worker
        p["flat"] = _nf_clean(SPOUSE_TAGS[i], nf, warn) if isinstance(nf, dict) and nf.get("on") is True else None
        P[i] = p
    a = None
    if status == "joint" and P[0]["working"] and P[1]["working"]:      # 20.4.1 household, NW5 (as 16.4 V8)
        v = _wh_sub(withholding_plan, "extraShareA")
        if not _wh_blank(v) and _wh_number(v):
            share = D(str(v))
            if share < 0:
                warn("withholdingPlan.extraShareA must be between 0 and 1; set to 0.")
                share = D(0)
            elif share > 1:
                warn("withholdingPlan.extraShareA must be between 0 and 1; set to 1.")
                share = D(1)
            a = int(rhu(share, 4) * 10000)
    rets, xs, es = [], {}, {}
    for r, g in enumerate(groups):
        ppl = [P[i] for i in g]
        vals = return_values[r]
        c_ss = vals.get("fed_excess_ss_credit")
        F = _ss_cents(c_ss) // 100 if _wh_number(c_ss) else 0
        T = {"fed": int(vals.get("fed_total_tax", 0)) - int(vals.get("fed_addl_medicare_withheld", 0)) - F,
             "ny": int(vals.get("ny_tax", 0)), "nyc": int(vals.get("nyc_tax", 0)),
             "yonkers": int(vals.get("yonkers_tax", 0)), "nj": int(vals.get("nj_total_tax", 0))}
        holder = P[g[0]]                                 # joint and one-person: spouses[0]; separate: spouses[r]
        ret = {"people": list(g)}
        for j in WH_TAXES:
            if j == "ny" and any(p["flat"] is not None for p in ppl):     # 22.5
                ret[j] = _np_flat_tax(year, home, ppl, T[j], holder["prior"][j], a, xs)
            else:
                ret[j] = _np_tax(year, home, j, ppl, T[j], holder["prior"][j], a, xs, es)
        rets.append(ret)
    for r, g in enumerate(groups):                       # 20.5.8 large-extra warnings
        for i in g:
            p = P[i]
            e_sum = sum(es.get((i, j), 0) for j in WH_TAXES)
            if not p["working"] or e_sum <= 0:
                continue
            gp = round_half_up(p["S"], p["P"])
            # 22.6: NW6 and NW7 do not count a flat person's ny
            mine = [j for j in WH_TAXES if any(_wh_roles(p, home, j)[:2]) and not (j == "ny" and p["flat"] is not None)]
            if all(rets[r][j]["route"] == "EXACT" for j in mine) and \
                    e_sum * 100 + sum(xs.get((i, j), 0) for j in mine) > gp:
                warn("%s extra withholding plus what is already withheld is more than each paycheck; an employer cannot "
                     "withhold more than the pay, so pay the rest directly." % SPOUSE_TAGS[i])
            elif e_sum * 100 * 100 > HELPER_EXTRA_WARN_PERCENT * gp:
                warn("%s extra withholding is more than half of each paycheck." % SPOUSE_TAGS[i])
    taxes = [ret[j] for ret in rets for j in WH_TAXES if ret[j]["status"] != "NOT_APPLICABLE"]
    if any(t["status"] == "NO_PLAN" for t in taxes):
        head = {"kind": "INCOMPLETE", "owe": 0, "back": 0, "after": None, "afterBack": 0}
    else:
        owe = sum(max(0, t["balance"]) for t in taxes)
        back = sum(max(0, -t["balance"]) for t in taxes)
        kind = "OWE" if owe > 0 else "REFUND" if any(-t["balance"] > t["tolerance"] for t in taxes) else "EVEN"
        after, after_back = None, 0
        if not any(t["status"] == "NEED_PAYCHECKS" for t in taxes):
            after_back = sum(max(0, -t["balanceAfter"]) for t in taxes if -t["balanceAfter"] > t["tolerance"])
            after = "EVEN" if after_back == 0 else "REFUND"
        head = {"kind": kind, "owe": owe, "back": back, "after": after, "afterBack": after_back}
    persons = [None, None]
    for i in on_returns:
        persons[i] = {"payChanged": P[i]["changed"], "paychecks": P[i]["P"],
                      "tableN": NP_TABLE_N.get(P[i]["P"]) if P[i]["P"] is not None else None}
    return {"returns": rets, "persons": persons, "headline": head, "warnings": warnings}


def main():
    data = json.load(sys.stdin)
    outs = []
    for x in data:
        r = compute(x)
        o = {"filingStatus": r["filingStatus"], "home": r["home"], "values": r["values"], "warnings": r["warnings"]}
        if "returns" in r:
            o["returns"] = r["returns"]
        outs.append(o)
    json.dump(outs, sys.stdout, indent=1)
    sys.stdout.write("\n")


if __name__ == "__main__":
    main()
