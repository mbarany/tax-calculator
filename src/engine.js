/*
 * Tax calculation engine: married filing jointly, full-year New Jersey residents,
 * working in New York and/or New Jersey. Tax years 2025 and 2026.
 *
 * Contract: docs/spec.md (the current rules); reasons for each choice are in docs/decisions.md.
 * Every figure lives in PARAMS with a citation to the research file and section
 * (research/01..09, 12, 13 under .claude/output/tax-calc/). "Rnn" below = research file nn.
 *
 * Pure function, no dependencies, no DOM. Works with Node require() and as a plain
 * browser script (attaches globalThis.TaxEngine).
 */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------------------
  // Rounding. One half-up helper used everywhere (R01 sec 1 "Rounding on the
  // return": drop under 50 cents, 50-99 cents round up; R03 1.2; R04 sec 9).
  // Half-up is applied to the magnitude (sign-symmetric) and tolerates binary
  // floating-point noise so that e.g. 1766.875 rounds to 1767.
  // ---------------------------------------------------------------------------
  function roundHalfUp(x, decimals) {
    var d = decimals || 0;
    var f = Math.pow(10, d);
    var sign = x < 0 ? -1 : 1;
    var s = Math.abs(x) * f;
    var r = Math.floor(s + 0.5 + 1e-9 + s * 1e-14);
    var out = sign * r / f;
    return out === 0 ? 0 : out; // no -0
  }
  function r4(x) { return roundHalfUp(x, 4); }
  function r7(x) { return roundHalfUp(x, 7); }
  function cents(x) { return roundHalfUp(x, 2); }
  function max0(x) { return x > 0 ? x : 0; }

  // ---------------------------------------------------------------------------
  // PARAMS: every year-specific number, with its research citation.
  // ---------------------------------------------------------------------------
  var PARAMS = {
    2025: {
      fed: {
        // R01 sec 1 table (RP24-40 sec 2.01 Table 1), MFJ rate schedule.
        brackets: [
          { over: 0, base: 0, rate: 0.10 },
          { over: 23850, base: 2385, rate: 0.12 },
          { over: 96950, base: 11157, rate: 0.22 },
          { over: 206700, base: 35302, rate: 0.24 },
          { over: 394600, base: 80398, rate: 0.32 },
          { over: 501050, base: 114462, rate: 0.35 },
          { over: 751600, base: 202154.50, rate: 0.37 }
        ],
        // R01 sec 1 "TCW MFJ (2025)" (I1040-25 p.80): TI x rate minus subtraction.
        tcw: [
          { upTo: 206700, rate: 0.22, sub: 10172.00 },
          { upTo: 394600, rate: 0.24, sub: 14306.00 },
          { upTo: 501050, rate: 0.32, sub: 45874.00 },
          { upTo: 751600, rate: 0.35, sub: 60905.50 },
          { upTo: Infinity, rate: 0.37, sub: 75937.50 }
        ],
        tableLimit: 100000,          // R01 sec 1 "Which method" (I1040-25 line 16)
        stdDeduction: 31500,         // R01 sec 2 (RP25-32 sec 3.01, OBBBA)
        // R01 sec 3 (Schedule 8812 2025)
        ctcPerChild: 2200, ctcAgeLimit: 17, odcPerDependent: 500,
        ctcPhaseoutThreshold: 400000, ctcPhaseoutStep: 1000, ctcPhaseoutRate: 0.05,
        actcMaxPerChild: 1700, actcEarnedFloor: 2500, actcEarnedRate: 0.15, actcPartIIBThreshold: 5100,
        // R01 sec 4 and R08 Part 2 item 2 (IRC 164(b)(7))
        saltCap: 40000, saltThreshold: 500000, saltPhaseRate: 0.30, saltFloor: 10000,
        // R05 F1 (60% cash limit), F2 (no non-itemizer deduction in 2025), F3 (no floor in 2025)
        charityPctLimit: 0.60, charityFloorRate: 0, nonItemizerCharityMax: 0,
        itemizedLimitation: null,    // R01 sec 5 / R05 F4: IRC 68 applies only after 2025
        // R08 1a (Form 2441 2025): 35% minus 1 point per $2,000 (or part) over $15,000, floor 20%
        care: { expenseCap1: 3000, expenseCap2: 6000, childAgeLimit: 13,
                basePoints: 35, s1Start: 15000, s1Width: 2000, s1MaxPoints: 15,
                s2Start: null, s2Width: null, s2MaxPoints: 0 },
        dcfsaLimit: 5000,            // R09 sec 10 line 21 (I2441-25: "Enter $5,000")
        // R09 sec 1a (RP24-40 sec .06; IRC 32(b)(1) statutory percentages), index = qualifying children 0..3
        eic: { creditPct: [0.0765, 0.34, 0.40, 0.45], phaseoutPct: [0.0765, 0.1598, 0.2106, 0.2106],
               maxCredit: [649, 4328, 7152, 8046], earnedAmount: [8490, 12730, 17880, 17880],
               phaseoutStart: [17730, 30470, 30470, 30470], phaseoutEnd: [26214, 57554, 64430, 68675],
               investmentLimit: 11950, band: 50 },
        // R07 sec 4 (RP24-40 sec 3.11; F6251-25; I6251-25)
        amt: { exemption: 137000, phaseoutStart: 1252700, phaseoutRate: 0.25, breakpoint: 239100, sub28: 4782 },
        // R07 sec 1 (RP24-40 sec 3.03; QDCGT lines 6 and 13)
        qdcgt: { zeroMax: 96700, fifteenMax: 600050 },
        // R07 sec 3 / R01 sec 10 (IRC 1411)
        niitRate: 0.038, niitThreshold: 250000,
        // R02 sec 2 (Form 8959; Pub 15)
        addlMedicareRate: 0.009, addlMedicareThreshold: 250000, addlMedicareWithholdThreshold: 200000
      },
      payroll: {
        // R02 sec 1, 2
        ssRate: 0.062, ssBase: 176100, medicareRate: 0.0145,
        // R02 sec 4 / R09 sec 4: DBL 0.5% capped $0.60/week x 52 = $31.20; PFL 0.388% of gross wages, max $354.53
        nyDblRate: 0.005, nyDblAnnualMax: 31.20, nyPflRate: 0.00388, nyPflMax: 354.53,
        // R02 sec 3: NJ worker rates and wage bases
        njUiRate: 0.003825, njWfRate: 0.000425, njUiBase: 43300,
        njTdiRate: 0.0023, njFliRate: 0.0033, njTdiFliBase: 165400
      },
      ny: {
        // R03 sec 2 (IT-203-I 2025 p.40): published MFJ schedule, whole-dollar bases
        schedule: [
          { over: 0, base: 0, rate: 0.04 },
          { over: 17150, base: 686, rate: 0.045 },
          { over: 23600, base: 976, rate: 0.0525 },
          { over: 27900, base: 1202, rate: 0.055 },
          { over: 161550, base: 8553, rate: 0.06 },
          { over: 323200, base: 18252, rate: 0.0685 },
          { over: 2155350, base: 143754, rate: 0.0965 },
          { over: 5000000, base: 418263, rate: 0.103 },
          { over: 25000000, base: 2478263, rate: 0.109 }
        ],
        tableTiLimit: 65000, worksheetAgi: 107650,   // R03 2.1 (IT-203-I p.39)
        // R03 3.1 (IT-203-I pp.41-42), MFJ worksheets
        ws1: { flatRate: 0.055, start: 107650, stop: 157650, tiMax: 161550 },
        wsHigh: [
          { tiOver: 161550, agiOver: 161550, rb: 333, ib: 807 },
          { tiOver: 323200, agiOver: 323200, rb: 1140, ib: 2747 },
          { tiOver: 2155350, agiOver: 2155350, rb: 3887, ib: 60350 },
          { tiOver: 5000000, agiOver: 5000000, rb: 64237, ib: 32500 }
        ],
        phaseInWidth: 50000, ws6Agi: 25000000, ws6Rate: 0.109,
        stdDeduction: 16050, dependentExemption: 1000,   // R03 sec 4
        eicRate: 0.30,                                   // R09 sec 3 IT-215 line 11
        // R09 sec 3 household credit table 2 (IT-203-I p.20, MFJ), keyed on FAGI "over / but not over";
        // sizes 1..7 then +extra per person over 7; over $32,000 no credit

        householdCredit: [
          { upTo: 5000, vals: [90, 105, 120, 135, 150, 165, 180], extra: 15 },
          { upTo: 6000, vals: [75, 90, 105, 120, 135, 150, 165], extra: 15 },
          { upTo: 7000, vals: [65, 80, 95, 110, 125, 140, 155], extra: 15 },
          { upTo: 20000, vals: [60, 75, 90, 105, 120, 135, 150], extra: 15 },
          { upTo: 22000, vals: [60, 70, 80, 90, 100, 110, 120], extra: 10 },
          { upTo: 25000, vals: [50, 60, 70, 80, 90, 100, 110], extra: 10 },
          { upTo: 28000, vals: [40, 45, 50, 55, 60, 65, 70], extra: 5 },
          { upTo: 32000, vals: [20, 25, 30, 35, 40, 45, 50], extra: 5 }
        ],
        // R09 sec 2: IT-216 (2025), nonresidents allowed. Tables verbatim from IT-216-I (2025) pp.5, 7
        // (tests/oracle-data/it216-2025.json). Rows are [but not over, decimal]; "over" = previous row.
        care: { caps: [3000, 6000, 7500, 8500, 9000], childAgeLimit: 13, worksheet1PlanMax: 5000,
                line10Table: [
                  [15000, 0.35], [17000, 0.34], [19000, 0.33], [21000, 0.32], [23000, 0.31], [25000, 0.30],
                  [27000, 0.29], [29000, 0.28], [31000, 0.27], [33000, 0.26], [35000, 0.25], [37000, 0.24],
                  [39000, 0.23], [41000, 0.22], [43000, 0.21], [Infinity, 0.20]
                ],
                limitationTable: [
                  [25000, 1.100], [25200, 1.099], [25400, 1.098], [25600, 1.097], [25800, 1.095], [26000, 1.094],
                  [26200, 1.093], [26400, 1.091], [26600, 1.090], [26800, 1.089], [27000, 1.087], [27200, 1.086],
                  [27400, 1.085], [27600, 1.083], [27800, 1.082], [28000, 1.081], [28200, 1.079], [28400, 1.078],
                  [28600, 1.077], [28800, 1.075], [29000, 1.074], [29200, 1.073], [29400, 1.071], [29600, 1.070],
                  [29800, 1.069], [30000, 1.067], [30200, 1.066], [30400, 1.065], [30600, 1.063], [30800, 1.062],
                  [31000, 1.061], [31200, 1.059], [31400, 1.058], [31600, 1.057], [31800, 1.055], [32000, 1.054],
                  [32200, 1.053], [32400, 1.051], [32600, 1.050], [32800, 1.049], [33000, 1.047], [33200, 1.046],
                  [33400, 1.045], [33600, 1.043], [33800, 1.042], [34000, 1.041], [34200, 1.039], [34400, 1.038],
                  [34600, 1.037], [34800, 1.035], [35000, 1.034], [35200, 1.033], [35400, 1.031], [35600, 1.030],
                  [35800, 1.029], [36000, 1.027], [36200, 1.026], [36400, 1.025], [36600, 1.023], [36800, 1.022],
                  [37000, 1.021], [37200, 1.019], [37400, 1.018], [37600, 1.017], [37800, 1.015], [38000, 1.014],
                  [38200, 1.013], [38400, 1.011], [38600, 1.010], [38800, 1.009], [39000, 1.007], [39200, 1.006],
                  [39400, 1.005], [39600, 1.003], [39800, 1.002], [40000, 1.001], [50000, 1.000], [50200, 1.162],
                  [50400, 1.150], [50600, 1.137], [50800, 1.125], [51000, 1.112], [51200, 1.099], [51400, 1.088],
                  [51600, 1.075], [51800, 1.062], [52000, 1.050], [52200, 1.037], [52400, 1.025], [52600, 1.013],
                  [52800, 1.000], [53000, 0.987], [53200, 0.975], [53400, 0.963], [53600, 0.950], [53800, 0.938],
                  [54000, 0.925], [54200, 0.912], [54400, 0.901], [54600, 0.888], [54800, 0.875], [55000, 0.863],
                  [55200, 0.927], [55400, 0.913], [55600, 0.900], [55800, 0.886], [56000, 0.872], [56200, 0.859],
                  [56400, 0.845], [56600, 0.831], [56800, 0.819], [57000, 0.805], [57200, 0.791], [57400, 0.778],
                  [57600, 0.764], [57800, 0.750], [58000, 0.737], [58200, 0.723], [58400, 0.709], [58600, 0.696],
                  [58800, 0.682], [59000, 0.668], [59200, 0.656], [59400, 0.642], [59600, 0.628], [59800, 0.615],
                  [60000, 0.601], [60200, 1.070], [60400, 1.047], [60600, 1.022], [60800, 0.996], [61000, 0.973],
                  [61200, 0.947], [61400, 0.922], [61600, 0.899], [61800, 0.873], [62000, 0.848], [62200, 0.824],
                  [62400, 0.799], [62600, 0.773], [62800, 0.750], [63000, 0.724], [63200, 0.699], [63400, 0.676],
                  [63600, 0.650], [63800, 0.625], [64000, 0.601], [64200, 0.576], [64400, 0.550], [64600, 0.527],
                  [64800, 0.502], [65000, 0.476], [150000, 0.600], [Infinity, 0.200]
                ] },
        // R03 sec 5 (IT-196-I 2025 p.18-21)
        itemized: { peaseThreshold: 408850, peaseRate: 0.03, peaseMaxShare: 0.80,
                    ws3Threshold: 200000 },
        giftsFollowFederalFloorOption: false,            // R08 Part 2 item 3b applies to 2026 only
        provisional: false
      },
      nj: {
        // R04 sec 2 Table B (MFJ), identical 2025/2026
        schedule: [
          { over: 0, rate: 0.014, sub: 0 },
          { over: 20000, rate: 0.0175, sub: 70.00 },
          { over: 50000, rate: 0.0245, sub: 420.00 },
          { over: 70000, rate: 0.035, sub: 1154.50 },
          { over: 80000, rate: 0.05525, sub: 2775.00 },
          { over: 150000, rate: 0.0637, sub: 4042.50 },
          { over: 500000, rate: 0.0897, sub: 17042.50 },
          { over: 1000000, rate: 0.1075, sub: 34842.50 }
        ],
        tableLimit: 100000, tableBand: 50,               // R04 sec 2
        personalExemption: 1000, dependentExemption: 1500, collegeExemption: 1000, collegeAgeLimit: 22, // R04 sec 3
        propertyTaxMax: 15000, propertyTaxCredit: 50, filingThreshold: 20000, propertyBenefitMin: 50,
        // R13 S1 (N.J.S.A. 54A:2-4 b(5), MFJ "$20,000 or less"), S2, S3: line 29 at or below this means line 43 = 0 (spec "New Jersey resident rules")
        noTaxGrossThreshold: 20000,   // R04 sec 4, 7a
        // R04 sec 6: NJ CTC 2025, children age 5 or younger, line 42 <= 80,000
        ctcMaxAge: 5,
        ctcTiers: [ { upTo: 30000, amt: 1000 }, { upTo: 40000, amt: 800 }, { upTo: 50000, amt: 600 },
                    { upTo: 60000, amt: 400 }, { upTo: 80000, amt: 200 } ],
        eitcRate: 0.40,                                  // R04 sec 6; R09 sec 6; spec "New Jersey resident rules"
        // R04 sec 6 / R08 1d Worksheet J tiers on line 42
        careTiers: [ { upTo: 30000, pct: 0.50 }, { upTo: 60000, pct: 0.40 }, { upTo: 90000, pct: 0.30 },
                     { upTo: 120000, pct: 0.20 }, { upTo: 150000, pct: 0.10 } ],
        cojDecimals: 7                                   // R04 7a line 3
      },
      // R08 Part 2 items 7a, 8e (validation warnings only)
      limits: { k401: 23500, dcfsa: 5000 },
      // R12 sec 1a / Table A: RP24-25 sec 2.01(1) self-only $4,300, family $8,550; IRC 223(b)(3)(B) catch-up $1,000
      hsa: { selfOnly: 4300, family: 8550, catchUp: 1000 },
      // spec "Year parameters": health FSA salary reduction limit per employee, RP24-40 sec 3.16
      healthFsaLimit: 3300
    },

    2026: {
      fed: {
        // R01 sec 1 (RP25-32 sec 4.01 Table 1)
        brackets: [
          { over: 0, base: 0, rate: 0.10 },
          { over: 24800, base: 2480, rate: 0.12 },
          { over: 100800, base: 11600, rate: 0.22 },
          { over: 211400, base: 35932, rate: 0.24 },
          { over: 403550, base: 82048, rate: 0.32 },
          { over: 512450, base: 116896, rate: 0.35 },
          { over: 768700, base: 206583.50, rate: 0.37 }
        ],
        // R01 sec 1 "TCW MFJ (2026)" (P1040-26 p.14)
        tcw: [
          { upTo: 100800, rate: 0.12, sub: 496.00 },
          { upTo: 211400, rate: 0.22, sub: 10576.00 },
          { upTo: 403550, rate: 0.24, sub: 14804.00 },
          { upTo: 512450, rate: 0.32, sub: 47088.00 },
          { upTo: 768700, rate: 0.35, sub: 62461.50 },
          { upTo: Infinity, rate: 0.37, sub: 77835.50 }
        ],
        tableLimit: 100000,          // R01 sec 1
        stdDeduction: 32200,         // R01 sec 2 (RP25-32 sec 4.14)
        ctcPerChild: 2200, ctcAgeLimit: 17, odcPerDependent: 500,           // R01 sec 3 (RP25-32 4.05; S8812-26)
        ctcPhaseoutThreshold: 400000, ctcPhaseoutStep: 1000, ctcPhaseoutRate: 0.05,
        actcMaxPerChild: 1700, actcEarnedFloor: 2500, actcEarnedRate: 0.15, actcPartIIBThreshold: 5100,
        saltCap: 40400, saltThreshold: 505000, saltPhaseRate: 0.30, saltFloor: 10000, // R01 sec 4; R08 Part 2 item 2
        // R05 F1 (60%), F2 (170(p) $2,000 MFJ), F3 (0.5% floor)
        charityPctLimit: 0.60, charityFloorRate: 0.005, nonItemizerCharityMax: 2000,
        // R01 sec 5 / R05 F4: IRS worksheet 5.4% over $768,700 (SPEC fidelity rule 5)
        itemizedLimitation: { threshold: 768700, rate: 0.054 },
        // R08 1a: 2026 statute and IRS draft table: 50% minus 1 pt per $2,000 over 15,000 (floor 35%),
        // minus 1 pt per $4,000 (joint) over 150,000 (floor 20%)
        care: { expenseCap1: 3000, expenseCap2: 6000, childAgeLimit: 13,
                basePoints: 50, s1Start: 15000, s1Width: 2000, s1MaxPoints: 15,
                s2Start: 150000, s2Width: 4000, s2MaxPoints: 15 },
        dcfsaLimit: 7500,            // R09 sec 10 line 21 (I2441-26D: "Enter $7,500")
        // R09 sec 1a (RP25-32 sec .06; IRC 32(b)(1) statutory percentages)
        eic: { creditPct: [0.0765, 0.34, 0.40, 0.45], phaseoutPct: [0.0765, 0.1598, 0.2106, 0.2106],
               maxCredit: [664, 4427, 7316, 8231], earnedAmount: [8680, 13020, 18290, 18290],
               phaseoutStart: [18140, 31160, 31160, 31160], phaseoutEnd: [26820, 58863, 65899, 70244],
               investmentLimit: 12200, band: 50 },
        // R07 sec 4 (RP25-32 sec 4.10; F6251-26D; I6251-26D)
        amt: { exemption: 140200, phaseoutStart: 1000000, phaseoutRate: 0.50, breakpoint: 244500, sub28: 4890 },
        qdcgt: { zeroMax: 98900, fifteenMax: 613700 },     // R07 sec 1 (RP25-32 sec 4.03)
        niitRate: 0.038, niitThreshold: 250000,           // R07 sec 3
        addlMedicareRate: 0.009, addlMedicareThreshold: 250000, addlMedicareWithholdThreshold: 200000 // R02 sec 2
      },
      payroll: {
        ssRate: 0.062, ssBase: 184500, medicareRate: 0.0145,            // R02 sec 1, 2
        nyDblRate: 0.005, nyDblAnnualMax: 31.20, nyPflRate: 0.00432, nyPflMax: 411.91, // R02 sec 4
        njUiRate: 0.003825, njWfRate: 0.000425, njUiBase: 44800,        // R02 sec 3
        njTdiRate: 0.0019, njFliRate: 0.0023, njTdiFliBase: 171100
      },
      ny: {
        // R03 sec 2: Tax Law 601(a)(1)(B)(vii) as amended by Ch. 59 L.2025 Part B sec 1
        schedule: [
          { over: 0, base: 0, rate: 0.039 },
          { over: 17150, base: 669, rate: 0.044 },
          { over: 23600, base: 953, rate: 0.0515 },
          { over: 27900, base: 1174, rate: 0.054 },
          { over: 161550, base: 8391, rate: 0.059 },
          { over: 323200, base: 17928, rate: 0.0685 },
          { over: 2155350, base: 143430, rate: 0.0965 },
          { over: 5000000, base: 417939, rate: 0.103 },
          { over: 25000000, base: 2477939, rate: 0.109 }
        ],
        tableTiLimit: 65000, worksheetAgi: 107650,   // R03 2.1 (assumed to carry over, R03 UNVERIFIED 1)
        // R03 3.2: Tax Law 601(d-5)(1) constants mapped onto the 2025 worksheet layout (derived)
        ws1: { flatRate: 0.054, start: 107650, stop: 157650, tiMax: 161550 },
        wsHigh: [
          { tiOver: 161550, agiOver: 161550, rb: 333, ib: 807 },
          { tiOver: 323200, agiOver: 323200, rb: 1140, ib: 3071 },
          { tiOver: 2155350, agiOver: 2155350, rb: 4211, ib: 60350 },
          { tiOver: 5000000, agiOver: 5000000, rb: 64561, ib: 32500 }
        ],
        phaseInWidth: 50000, ws6Agi: 25000000, ws6Rate: 0.109,
        stdDeduction: 16050, dependentExemption: 1000,   // R03 sec 4 (statute 614, 616 unchanged)
        eicRate: 0.30,                                   // R03 sec 6; 2026 not re-verified (R03 UNVERIFIED 4)
        householdCredit: null,                           // filled below from 2025 (R03 UNVERIFIED 4)
        care: null,                                      // R08 1c: no NY credit for nonresidents in 2026
        // R05 ambiguity 6: use 2025 NY itemized mechanics and thresholds, provisional (R03 UNVERIFIED 3)
        itemized: { peaseThreshold: 408850, peaseRate: 0.03, peaseMaxShare: 0.80,
                    ws3Threshold: 200000 },
        // R08 Part 2 item 3b / spec "Options": NY gifts follow the federal 0.5% floor only when the
        // option is explicitly true (2026 only); by default IT-196 line 16 is the cash gift with no floor (R05 NY)
        giftsFollowFederalFloorOption: true,
        provisional: true
      },
      nj: {
        schedule: null,                                  // R04 sec 2: identical to 2025 (filled below)
        tableLimit: 100000, tableBand: 50,
        personalExemption: 1000, dependentExemption: 1500, collegeExemption: 1000, collegeAgeLimit: 22,
        propertyTaxMax: 15000, propertyTaxCredit: 50, filingThreshold: 20000, propertyBenefitMin: 50,
        // R13 S1 (N.J.S.A. 54A:2-4 b(5), MFJ "$20,000 or less"), S2, S3: line 29 at or below this means line 43 = 0 (spec "New Jersey resident rules")
        noTaxGrossThreshold: 20000,
        ctcMaxAge: 5,
        // R04 sec 6: 2026 NJ CTC amounts (I-2026 p.44)
        ctcTiers: [ { upTo: 30000, amt: 1250 }, { upTo: 40000, amt: 1000 }, { upTo: 50000, amt: 750 },
                    { upTo: 60000, amt: 500 }, { upTo: 80000, amt: 250 } ],
        eitcRate: 0.40,
        careTiers: null,                                 // R08 1d: identical both years (filled below)
        cojDecimals: 7
      },
      limits: { k401: 24500, dcfsa: 7500 },              // R08 Part 2 items 7a, 8e
      // R12 sec 1a / Table A: RP25-19 sec 2.01(1) self-only $4,400, family $8,750; IRC 223(b)(3)(B) catch-up $1,000
      hsa: { selfOnly: 4400, family: 8750, catchUp: 1000 },
      // spec "Year parameters": health FSA salary reduction limit per employee, RP25-32 sec 4.15
      healthFsaLimit: 3400
    }
  };
  PARAMS[2026].ny.householdCredit = PARAMS[2025].ny.householdCredit;
  PARAMS[2026].nj.schedule = PARAMS[2025].nj.schedule;
  PARAMS[2026].nj.careTiers = PARAMS[2025].nj.careTiers;

  // R09 sec 1c (IRC 152(c)(3)(A)): EIC qualifying child is under 19, or a student under 24.
  var EIC_CHILD_AGE_LIMIT = 19, EIC_STUDENT_AGE_LIMIT = 24;

  // ---------------------------------------------------------------------------
  // FEDERAL TAX FUNCTIONS
  // ---------------------------------------------------------------------------
  function fedSchedule(ti, F) {
    var row = F.brackets[0];
    for (var i = 0; i < F.brackets.length; i++) if (ti > F.brackets[i].over) row = F.brackets[i];
    return row.base + row.rate * (ti - row.over);
  }
  // R01 sec 1: bands $0-5, $5-15, $15-25, $25 bands to $3,000, $50 bands to $100,000; midpoint rule.
  function fedTableMidpoint(ti) {
    if (ti < 5) return 2.5;
    if (ti < 15) return 10;
    if (ti < 25) return 20;
    if (ti < 3000) return Math.floor(ti / 25) * 25 + 12.5;
    return Math.floor(ti / 50) * 50 + 25;
  }
  function fedTableTax(ti, F) { return roundHalfUp(fedSchedule(fedTableMidpoint(ti), F)); }
  function fedTcw(ti, F) {
    for (var i = 0; i < F.tcw.length; i++) if (ti <= F.tcw[i].upTo) return ti * F.tcw[i].rate - F.tcw[i].sub;
    return 0;
  }
  // Tax on an amount: Tax Table below $100,000 (whole dollars), TCW at/above (cents kept).
  function fedTaxCents(amount, F) {
    if (amount < F.tableLimit) return fedTableTax(amount, F);
    return fedTcw(amount, F);
  }
  function fedTax(amount, F) { return roundHalfUp(fedTaxCents(amount, F)); }

  // R07 sec 1: Qualified Dividends and Capital Gain Tax Worksheet. Cents kept on every line; Tax Table
  // lines take the whole-dollar table value; only line 25 is rounded (spec "Federal rules").
  function qdcgtWorksheet(ti, qd, schedDLine3, F) {
    var Q = F.qdcgt, L = {};
    L[1] = ti; L[2] = qd; L[3] = schedDLine3; L[4] = L[2] + L[3];
    L[5] = max0(L[1] - L[4]); L[6] = Q.zeroMax; L[7] = Math.min(L[1], L[6]);
    L[8] = Math.min(L[5], L[7]); L[9] = L[7] - L[8]; L[10] = Math.min(L[1], L[4]);
    L[11] = L[9]; L[12] = L[10] - L[11]; L[13] = Q.fifteenMax; L[14] = Math.min(L[1], L[13]);
    L[15] = L[5] + L[9]; L[16] = max0(L[14] - L[15]); L[17] = Math.min(L[12], L[16]);
    L[18] = L[17] * 0.15; L[19] = L[9] + L[17]; L[20] = L[10] - L[19]; L[21] = L[20] * 0.20;
    L[22] = fedTaxCents(L[5], F); L[23] = L[18] + L[21] + L[22]; L[24] = fedTaxCents(L[1], F);
    L[25] = roundHalfUp(Math.min(L[23], L[24]));
    return L;
  }

  // R01 sec 4 / R08 Part 2 item 2: Schedule A SALT worksheet, no internal rounding.
  function saltLimit(line5d, magi, F) {
    if (line5d <= F.saltFloor) return roundHalfUp(line5d);
    var l8 = F.saltCap - F.saltPhaseRate * max0(magi - F.saltThreshold);
    var l9 = Math.max(l8, F.saltFloor);
    return roundHalfUp(Math.min(l9, line5d));
  }

  // R08 1a: applicable percentage in integer points (also the 2025 table used by NY IT-216 line 10).
  function careRatePoints(agi, C) {
    var pts = C.basePoints - Math.min(C.s1MaxPoints, Math.ceil(max0(agi - C.s1Start) / C.s1Width));
    if (C.s2Start != null) pts -= Math.min(C.s2MaxPoints, Math.ceil(max0(agi - C.s2Start) / C.s2Width));
    return pts;
  }

  // R09 sec 1b: EIC Table cell rule (verified against every MFJ cell, 0 mismatches). $50 bands
  // [lo, lo+50); first band [1,50) has midpoint 25; the band strictly containing the completed
  // phaseout amount is the footnote sub-band [lo, end) with midpoint (lo+end)/2; at or above the
  // completed phaseout amount the credit is 0. A band strictly containing the earned income amount
  // or the threshold phaseout amount shows the maximum credit. Otherwise round half up, floor 0.
  function eicTable(x, n, E) {
    if (x < 1) return 0;
    var end = E.phaseoutEnd[n];
    if (x >= end) return 0;
    var lo = Math.floor(x / E.band) * E.band, hi = lo + E.band;
    var maxC = E.maxCredit[n], eia = E.earnedAmount[n], thr = E.phaseoutStart[n];
    if ((lo < eia && eia < hi) || (lo < thr && thr < hi)) return maxC;
    var m = (lo < end && end < hi) ? (lo + end) / 2 : (lo === 0 ? 25 : lo + E.band / 2);
    var v = Math.min(E.creditPct[n] * m, maxC) - E.phaseoutPct[n] * max0(m - thr);
    return max0(roundHalfUp(v));
  }
  // R09 sec 1b: EIC Worksheet A (MFJ). Line 2 = table(earned); if AGI equals earned income or is
  // under the MFJ threshold phaseout amount, line 6 = line 2; else the smaller of table(earned), table(AGI).
  function eicWorksheetA(earned, agi, n, E) {
    var L = { 1: earned, 2: eicTable(earned, n, E), 3: agi };
    if (L[3] === L[1] || L[3] < E.phaseoutStart[n]) { L[6] = L[2]; }
    else { L[5] = eicTable(L[3], n, E); L[6] = Math.min(L[2], L[5]); }
    return L;
  }

  function amt2628(x, A) { return x <= A.breakpoint ? x * 0.26 : x * 0.28 - A.sub28; }

  // ---------------------------------------------------------------------------
  // NEW YORK TAX FUNCTIONS
  // ---------------------------------------------------------------------------
  function nySchedulePublished(ti, N) {
    var row = N.schedule[0];
    for (var i = 0; i < N.schedule.length; i++) if (ti > N.schedule[i].over) row = N.schedule[i];
    return row.base + row.rate * (ti - row.over);
  }
  // R03 3.3: table cells = round-half-up(tax at midpoint using UNROUNDED cumulative amounts).
  function nyScheduleExact(ti, N) {
    var tax = 0, s = N.schedule;
    for (var i = 0; i < s.length; i++) {
      var lo = s[i].over, hi = i + 1 < s.length ? s[i + 1].over : Infinity;
      if (ti > lo) tax += s[i].rate * (Math.min(ti, hi) - lo);
    }
    return tax;
  }
  function nyTableMidpoint(ti) {
    if (ti < 13) return 6.5;
    if (ti < 25) return 19;
    if (ti < 50) return 37.5;
    if (ti < 100) return 75;
    return Math.floor(ti / 50) * 50 + 25;
  }
  function nyTableTax(ti, N) { return roundHalfUp(nyScheduleExact(nyTableMidpoint(ti), N)); }

  // R03 2.1 and sec 3: IT-203 line 38 (full-year-resident basis), returns {tax, method, lines}.
  function nyLine38(ti, nyagi, N) {
    if (nyagi <= N.worksheetAgi) {
      if (ti < N.tableTiLimit) return { tax: nyTableTax(ti, N), method: 'table' };
      return { tax: roundHalfUp(nySchedulePublished(ti, N)), method: 'rate schedule' };
    }
    if (nyagi > N.ws6Agi) return { tax: roundHalfUp(ti * N.ws6Rate), method: 'worksheet 6' };
    var L = {};
    if (ti <= N.ws1.tiMax) {
      L[1] = nyagi; L[2] = ti; L[3] = ti * N.ws1.flatRate;
      if (nyagi >= N.ws1.stop) { L[9] = L[3]; }
      else {
        L[4] = nySchedulePublished(ti, N); L[5] = L[3] - L[4]; L[6] = nyagi - N.ws1.start;
        L[7] = r4(L[6] / N.phaseInWidth); L[8] = L[5] * L[7]; L[9] = L[4] + L[8];
      }
      return { tax: roundHalfUp(L[9]), method: 'worksheet 1', lines: L };
    }
    var ws = null, idx = 0;
    for (var i = 0; i < N.wsHigh.length; i++) if (ti > N.wsHigh[i].tiOver) { ws = N.wsHigh[i]; idx = i + 2; }
    L[1] = nyagi; L[2] = ti; L[3] = nySchedulePublished(ti, N); L[4] = ws.rb; L[5] = ws.ib;
    L[6] = nyagi - ws.agiOver; L[7] = Math.min(L[6], N.phaseInWidth); L[8] = r4(L[7] / N.phaseInWidth);
    L[9] = L[5] * L[8]; L[10] = L[3] + L[4] + L[9];
    return { tax: roundHalfUp(L[10]), method: 'worksheet ' + idx, lines: L };
  }

  // R09 sec 3 household credit table 2 (MFJ), keyed on federal AGI and household size.
  function nyHouseholdCredit(fagi, size, N) {
    var rows = N.householdCredit;
    for (var i = 0; i < rows.length; i++) {
      if (fagi <= rows[i].upTo) {
        var v = rows[i].vals;
        return size <= 7 ? v[Math.max(1, size) - 1] : v[6] + rows[i].extra * (size - 7);
      }
    }
    return 0;
  }

  // IT-203 line 45 (R03 1.3): 4 decimals, no cap, 0 if either column <= 0.
  function nyIncomePct(nyCol, fedCol) {
    if (nyCol <= 0 || fedCol <= 0) return 0;
    return r4(nyCol / fedCol);
  }

  // R09 sec 2: IT-216 table lookup, "Over" exclusive / "But not over" inclusive; the first row
  // covers any amount up to its limit including zero or negative.
  function nyCareTableLookup(x, table) {
    for (var i = 0; i < table.length; i++) if (x <= table[i][0]) return table[i][1];
    return table[table.length - 1][1];
  }
  function nyCareLine10(fagi, C) { return nyCareTableLookup(fagi, C.line10Table); }
  function nyCareDecimal(nyagi, C) { return nyCareTableLookup(nyagi, C.limitationTable); }

  // R03 sec 5 / R05 NY: IT-196 for this couple (taxes, mortgage interest, cash gifts).
  function nyItemized(a, N) {
    var I = N.itemized, L = {};
    L[5] = a.incomeTaxes; L[6] = a.realEstate; L[9] = L[5] + L[6];
    L[15] = a.mortgage; L[19] = a.gifts;
    var total = L[9] + L[15] + L[19];
    var pease = null;
    if (a.fagi > I.peaseThreshold) {
      pease = {}; pease[1] = total; pease[2] = 0; pease[3] = pease[1] - pease[2];
      pease[4] = pease[3] * I.peaseMaxShare; pease[5] = a.fagi; pease[6] = I.peaseThreshold;
      pease[7] = pease[5] - pease[6]; pease[8] = pease[7] * I.peaseRate;
      pease[9] = Math.min(pease[4], pease[8]); pease[10] = pease[1] - pease[9];
      L[40] = roundHalfUp(pease[10]);
      // R09 sec 7: line 41 Worksheet 2 (FAGI over $408,850). Adjustment A = line 5 income taxes.
      var ws2 = { 1: pease[9], 2: pease[3] };
      ws2[3] = ws2[2] > 0 ? r4(ws2[1] / ws2[2]) : 0;
      ws2[4] = L[5]; ws2[5] = 0; ws2[6] = ws2[4] + ws2[5];
      ws2[7] = roundHalfUp(ws2[6] * ws2[3]); ws2[8] = ws2[6] - ws2[7];
      ws2[9] = 0; ws2[10] = 0; ws2[11] = ws2[8] + ws2[9] + ws2[10];
      L[41] = ws2[11];
      pease.worksheet2 = ws2;
    } else {
      L[40] = total; L[41] = L[5];   // R09 sec 7: FAGI <= $408,850, line 41 = adjustment A (line 5)
    }
    L[42] = L[40] - L[41]; L[45] = L[42];
    var y = a.nyagi;
    if (y > 10000000) { L[47] = roundHalfUp(L[19] * 0.25); }
    else if (y > 1000000) { L[47] = roundHalfUp(L[19] * 0.50); }
    else {
      var l46 = 0;
      if (y > 525000) l46 = L[45] * 0.50;
      else if (y > 475000) {
        var w3 = L[45] * 0.25; l46 = w3 + r4(Math.min(y - 475000, 50000) / 50000) * w3;
      } else if (y > 100000 && y > I.ws3Threshold) {
        l46 = r4(Math.min(y - I.ws3Threshold, 50000) / 50000) * (L[45] * 0.25);
      }
      L[46] = roundHalfUp(l46); L[47] = L[45] - L[46];
    }
    L[49] = L[47];
    return { lines: L, pease: pease, deduction: L[49] };
  }

  // ---------------------------------------------------------------------------
  // NEW JERSEY TAX FUNCTIONS
  // ---------------------------------------------------------------------------
  function njSchedule(x, J) {
    var row = J.schedule[0];
    for (var i = 0; i < J.schedule.length; i++) if (x > J.schedule[i].over) row = J.schedule[i];
    return x * row.rate - row.sub;
  }
  // Tax from the bracket rates alone (each bracket's rate on the income inside it). Table B's printed
  // 70,000-80,000 subtraction (1,154.50) is $0.50 off this; the published tax table follows the brackets.
  function njCumulativeTax(x, J) {
    var tax = 0, s = J.schedule;
    for (var i = 0; i < s.length; i++) {
      var top = i + 1 < s.length ? s[i + 1].over : Infinity;
      if (x > s[i].over) tax += (Math.min(x, top) - s[i].over) * s[i].rate;
    }
    return tax;
  }
  // spec "New Jersey resident rules": below $100,000 the NJ Tax Table cell = round_half_up(cumulative tax at the
  // $50 band midpoint); verified against every MFJ row of the 2025 and 2026 NJ-1040 tax tables.
  function njTax(x, J) {
    if (x < J.tableLimit) return roundHalfUp(njCumulativeTax(Math.floor(x / J.tableBand) * J.tableBand + J.tableBand / 2, J));
    return roundHalfUp(njSchedule(x, J));
  }

  // R04 7a: one Schedule NJ-COJ column.
  function njCojSchedule(c, line2, line4, line5, J) {
    var L = {};
    L[1] = Math.min(c.line1, line2); L[2] = line2;
    L[3] = L[2] > 0 ? roundHalfUp(L[1] / L[2], J.cojDecimals) : 0;
    L[4] = line4; L[5] = line5; L[6] = max0(L[4] - L[5]); L[7] = njTax(L[6], J);
    L[8] = roundHalfUp(L[7] * L[3]);
    // R04 7a box 9a: tax on the adjusted amount when line 1 was reduced.
    var box9a = c.box9a;
    if (c.incomeTaxedThere > 0 && L[1] < c.incomeTaxedThere) box9a = roundHalfUp(c.box9a * L[1] / c.incomeTaxedThere);
    L['9a'] = box9a;
    L[9] = Math.min(L[8], box9a, L[7]);
    return L;
  }

  // R04 4 (Worksheet H) and 7a (Worksheet I): property tax deduction vs $50 credit with COJ.
  function njPropertyAndCoj(a, J) {
    var eligible = a.propertyTax > 0 && a.line29 > J.filingThreshold;
    var ded = eligible ? Math.min(roundHalfUp(a.propertyTax), J.propertyTaxMax) : 0;
    var cojs = a.cojs || [];
    function column(line5) {
      var sched = cojs.map(function (c) { return njCojSchedule(c, a.line29, a.line39, line5, J); });
      // spec "New Jersey resident rules": no NJ tax (so no COJ credit) when line 29 <= $20,000, even with line 42 > 0.
      var tax = a.line29 <= J.noTaxGrossThreshold ? 0 : njTax(max0(a.line39 - line5), J);
      var credit = sched.reduce(function (s, x) { return s + x[9]; }, 0);
      return { tax: tax, credit: Math.min(credit, tax), schedules: sched };
    }
    var B = column(0), A = eligible ? column(ded) : null;
    var wsI = null, useDed = false;
    if (eligible) {
      wsI = { '3A': A.tax - A.credit, '3B': B.tax - B.credit };
      wsI[4] = wsI['3B'] - wsI['3A'];
      useDed = wsI[4] >= J.propertyBenefitMin;
    }
    var col = useDed ? A : B;
    return {
      eligible: eligible, deductionAmount: ded, worksheetI: wsI, useDeduction: useDed,
      line41: useDed ? ded : 0, line42: max0(a.line39 - (useDed ? ded : 0)),
      line43: col.tax, line44: col.credit,
      line56: eligible && !useDed ? J.propertyTaxCredit : 0,
      columnA: A, columnB: B
    };
  }

  function tierLookup(x, tiers, key) {
    for (var i = 0; i < tiers.length; i++) if (x <= tiers[i].upTo) return tiers[i][key];
    return 0;
  }

  // ---------------------------------------------------------------------------
  // INPUT PREPARATION AND VALIDATION
  // ---------------------------------------------------------------------------
  // spec "Validation and clamps" (R12 sec 1b): legal limit for payroll (cafeteria-plan) HSA contributions.
  // c_i = entered hsa (0 for a spouse with no work state or no salary), k_i = catch-up part, b_i = c_i - k_i.
  function hsaLegalClamp(input, P, year, num, warn) {
    var H = P.hsa;
    var coverage = input.hsaCoverage === 'self' ? 'self' : 'family';
    function quietNum(v) {                       // num() without warnings (salary warnings come later, in order)
      if (v === null || v === undefined || v === '') return 0;
      v = Number(v);
      return isFinite(v) && v > 0 ? v : 0;
    }
    var sps = [0, 1].map(function (i) {
      var s = (input.spouses && input.spouses[i]) || {};
      var tag = i === 0 ? 'Spouse 1' : 'Spouse 2';
      var ws = s.workState === 'NY' || s.workState === 'NJ' ? s.workState : 'none';
      var salary = ws === 'none' ? 0 : quietNum(s.salary);
      var entered = num(s.hsa, tag + ' HSA');
      var c = entered;
      if (c > 0 && salary === 0) {
        warn(tag + (ws === 'none' ? ' has no work state' : ' has no salary') + '; HSA through payroll set to 0.');
        c = 0;
      }
      var age55 = s.age55 === true;
      var k = age55 ? Math.min(c, H.catchUp) : 0;
      return { tag: tag, entered: entered, age55: age55, c: c, k: k, b: c - k };
    });
    var tail = ' The excess is not counted. An excess left in the account is taxable and owes a 6% excise tax (not computed). ' +
               'The limit also counts employer HSA contributions, which this calculator does not include.';
    if (coverage === 'self') {
      sps.forEach(function (x) {
        var lim = H.selfOnly + (x.age55 ? H.catchUp : 0);
        x.allowed = Math.min(x.c, lim);
        if (x.allowed < x.c) {
          warn(x.tag + ' HSA above the ' + year + ' self-only limit of $' + lim +
               (x.age55 ? ' ($' + H.selfOnly + ' plus the $' + H.catchUp + ' age 55 catch-up)' : '') + '; reduced to $' + lim + '.' + tail);
        }
      });
    } else {
      var bSum = sps[0].b + sps[1].b;
      if (bSum <= H.family) {
        sps.forEach(function (x) { x.allowed = x.c; });
      } else {
        // spec "Validation and clamps": the smaller b_i gets its proportional share (cents, half-up), the other spouse the rest
        // of the family limit, so the basic shares total exactly the limit; equal b_i split it in half.
        var share;
        if (sps[0].b === sps[1].b) share = [H.family / 2, H.family / 2];
        else {
          var lo = sps[0].b < sps[1].b ? 0 : 1, small = cents(sps[lo].b * H.family / bSum);
          share = []; share[lo] = small; share[1 - lo] = cents(H.family - small);
        }
        sps.forEach(function (x, i) { x.allowed = x.k + share[i]; });
        warn('HSA contributions above the ' + year + ' family limit of $' + H.family + ' (plus $' + H.catchUp +
             ' catch-up for each spouse age 55 or older, usable only by that spouse); the family limit was divided in proportion to each spouse\'s contributions.' + tail);
      }
    }
    return { coverage: coverage, limits: H, spouses: sps, allowed: sps.map(function (x) { return x.allowed; }),
             anyEntered: sps[0].entered > 0 || sps[1].entered > 0 };
  }

  function prepare(input, warn) {
    input = input || {};
    var year = Number(input.year);
    if (!Object.prototype.hasOwnProperty.call(PARAMS, year)) throw new Error('year must be 2025 or 2026');
    var P = PARAMS[year];
    var optIn = input.options || {};
    var opt = {
      // spec "Options": only an explicit true applies the federal floor to NY gifts; missing means false.
      ny2026CharityUsesFederalFloor: optIn.ny2026CharityUsesFederalFloor === true,
      niitStateTaxAllocation: optIn.niitStateTaxAllocation === 'none' ? 'none' : 'prorate'
    };
    function num(v, label) {
      if (v === null || v === undefined || v === '') return 0;
      v = Number(v);
      if (!isFinite(v)) { warn(label + ' is not a number; treated as 0.'); return 0; }
      if (v < 0) { warn(label + ' was negative; set to 0.'); return 0; }
      return v;
    }
    function optNum(v, label) {
      if (v === null || v === undefined || v === '') return null;
      return num(v, label);
    }
    var dcIn = input.dcfsa || {};
    var dcSpouse = Number(dcIn.spouse) === 1 ? 1 : 0;
    var dcfsa = num(dcIn.amount, 'Dependent care FSA');
    // spec "Validation and clamps" / R09 sec 10 line 21: clamp to the statutory exclusion limit.
    if (dcfsa > P.fed.dcfsaLimit) {
      warn('Dependent care FSA above the ' + year + ' limit of $' + P.fed.dcfsaLimit + '; clamped to the limit.');
      dcfsa = P.fed.dcfsaLimit;
    }
    // spec "Validation and clamps": payroll HSA legal-limit clamp, run before the salary clamp.
    var hsaInfo = hsaLegalClamp(input, P, year, num, warn);
    var spouses = [];
    for (var i = 0; i < 2; i++) {
      var s = (input.spouses && input.spouses[i]) || {};
      var tag = i === 0 ? 'Spouse 1' : 'Spouse 2';
      var ws = s.workState === 'NY' || s.workState === 'NJ' ? s.workState : 'none';
      var salary = num(s.salary, tag + ' salary');
      if (ws === 'none' && salary > 0) { warn(tag + ' has no work state; salary ignored.'); salary = 0; }
      var k401 = num(s.k401, tag + ' 401(k)'), health = num(s.healthPremiums, tag + ' health premiums');
      // decisions 2026-12-09 "Health FSA limit is per plan year": the limit is per plan year, so an amount above it is used as entered (warning only).
      var healthFsa = num(s.healthFsa, tag + ' health FSA');
      if (healthFsa > P.healthFsaLimit) {
        warn(tag + ' health FSA above the ' + year + ' plan-year limit of $' + P.healthFsaLimit + '; used as entered.');
      }
      // spec "Validation and clamps" check 7: when pre-tax amounts exceed salary, reduce the
      // payroll HSA first, then health premiums, then the health FSA, then the dependent care FSA, then the 401(k).
      var dc = i === dcSpouse ? dcfsa : 0;
      var hsa = hsaInfo.allowed[i];
      var excess = hsa + k401 + health + healthFsa + dc - salary;
      if (excess > 0) {
        warn(tag + ' pre-tax amounts exceed salary; reduced in order ' + (hsa > 0 ? 'HSA, ' : '') + 'health premiums, ' +
             (healthFsa > 0 ? 'health FSA, ' : '') + 'dependent care FSA, 401(k).');
        var cut = Math.min(hsa, excess); hsa -= cut; excess -= cut;
        cut = Math.min(health, excess); health -= cut; excess -= cut;
        cut = Math.min(healthFsa, excess); healthFsa -= cut; excess -= cut;
        cut = Math.min(dc, excess); dc -= cut; excess -= cut;
        cut = Math.min(k401, excess); k401 -= cut;
      }
      hsaInfo.spouses[i].afterSalaryClamp = hsa;
      if (k401 > P.limits.k401) warn(tag + ' 401(k) above the ' + year + ' elective deferral limit of $' + P.limits.k401 + '.');
      var w = s.withheld || {};
      spouses.push({
        workState: ws, salary: salary, k401: k401, health: health, healthFsa: healthFsa, hsa: hsa, dcfsa: dc,
        withheld: { fed: optNum(w.fed, tag + ' federal withholding'), ny: optNum(w.ny, tag + ' NY withholding'), nj: optNum(w.nj, tag + ' NJ withholding') }
      });
    }
    dcfsa = spouses[0].dcfsa + spouses[1].dcfsa;
    // spec "Validation and clamps" check 9: one household warning, numbers unchanged.
    if (spouses[0].healthFsa + spouses[1].healthFsa > 0 && spouses[0].hsa + spouses[1].hsa > 0) {
      warn('Health FSA and HSA both entered: a general-purpose health FSA normally blocks HSA contributions for both spouses; only a limited-purpose FSA allows both.');
    }
    var deps = (input.dependents || []).map(function (d, k) {
      var age = Math.floor(num(d && d.age, 'Dependent ' + (k + 1) + ' age'));
      return { age: age, student: !!(d && d.student) };
    });
    var ordDiv = num(input.ordDividends, 'Ordinary dividends');
    var qualDiv = num(input.qualDividends, 'Qualified dividends');
    if (qualDiv > ordDiv) { warn('Qualified dividends exceed ordinary dividends; clamped.'); qualDiv = ordDiv; }
    return {
      year: year, P: P, opt: opt, spouses: spouses, dcfsa: dcfsa, dcSpouse: dcSpouse, deps: deps, hsaInfo: hsaInfo,
      childcare: num(input.childcare, 'Childcare'), interest: num(input.interest, 'Interest'),
      ordDiv: ordDiv, qualDiv: qualDiv, st: num(input.stGains, 'Short-term gains'), lt: num(input.ltGains, 'Long-term gains'),
      donations: num(input.donations, 'Donations'), propertyTax: num(input.propertyTax, 'Property tax'),
      mortgage: num(input.mortgageInterest, 'Mortgage interest')
    };
  }

  // ---------------------------------------------------------------------------
  // CORE
  // ---------------------------------------------------------------------------
  function computeCore(input) {
    var warnings = [];
    function warn(m) { if (warnings.indexOf(m) < 0) warnings.push(m); }
    var c = prepare(input, warn);
    var P = c.P, F = P.fed, PR = P.payroll, N = P.ny, J = P.nj, year = c.year;
    var sp = c.spouses;

    // ---- Wages (spec "Wage definitions": HSA and health FSA after both clamps) ----
    sp.forEach(function (s) {
      s.box1 = s.salary - s.k401 - s.health - s.healthFsa - s.hsa - s.dcfsa;  // R01 sec 7; R12 Table B (box 1 reduces)
      s.ssWages = s.salary - s.health - s.healthFsa - s.hsa - s.dcfsa;         // W-2 boxes 3/5 (R02 sec 2 note; R12 sec 3)
      s.njWages = s.salary - s.k401;  // R04 1a, R08 Part 2 1a-1b; R12 sec 4: HSA stays in; TB-39(R) ex. 2: health FSA stays in
    });

    // ---- Form 2441 Part III: dependent care benefits (R09 sec 10) ----
    var careKids = c.deps.filter(function (d) { return d.age < F.care.childAgeLimit; }).length;
    var earnedBox1 = sp.map(function (s) { return roundHalfUp(s.box1); });
    var qualifiedCare = careKids > 0 ? roundHalfUp(c.childcare) : 0;   // expenses count only for a qualifying person
    var p3 = null, excludedBenefits = 0, taxableBenefits = 0;
    if (c.dcfsa > 0) {
      p3 = {};
      p3[12] = roundHalfUp(c.dcfsa);     // W-2 box 10 (clamped to the limit, so nothing is in box 1)
      p3[13] = 0;                        // grace-period carryover: no input (R09 sec 10 line 13)
      // spec "Validation and clamps" check 11: FSA above qualified expenses (all of it with no child under 13) is forfeited.
      p3[14] = max0(p3[12] + p3[13] - qualifiedCare);
      if (p3[14] > 0) warn('Dependent care FSA above your childcare costs is treated as forfeited');
      p3[15] = p3[12] + p3[13] - p3[14];
      p3[16] = qualifiedCare;
      p3[17] = Math.min(p3[15], p3[16]);
      p3[18] = earnedBox1[0]; p3[19] = earnedBox1[1];
      p3[20] = max0(Math.min(p3[17], p3[18], p3[19]));
      p3[21] = F.dcfsaLimit;
      p3[22] = 0;                        // no sole proprietorship / partnership benefits
      p3[23] = p3[15] - p3[22];
      p3[24] = 0;                        // deductible benefits: min(20, 21, 22) = 0 for W-2 employees
      p3[25] = Math.min(p3[20], p3[21]); // excluded benefits (line 22 "No")
      p3[26] = max0(p3[23] - p3[25]);    // taxable benefits -> Form 1040 line 1e
      excludedBenefits = p3[25]; taxableBenefits = p3[26];
      if (taxableBenefits > 0) warn('Part of the dependent care FSA ($' + taxableBenefits + ') is not excludable and is added to wages (Form 2441 line 26).');
      if (careKids === 0) warn('Dependent care FSA entered but no dependent under 13.');
    }
    sp.forEach(function (s, i) { s.taxableBenefits = i === c.dcSpouse ? taxableBenefits : 0; });

    // spec "General rounding rules": each wage form line rounds the raw (cents) sum of its amounts once; per-spouse
    // figures are round(own raw amount), display only. Line 26 taxable benefits belong to the FSA spouse.
    sp.forEach(function (s) { s.fedWagesRaw = s.box1 + s.taxableBenefits; });
    function rawSumOf(field, pred) {
      return sp.reduce(function (acc, s) { return pred(s) ? acc + s[field] : acc; }, 0);
    }
    function isNY(s) { return s.workState === 'NY'; }
    function anySpouse() { return true; }
    var fedWagesTotal = roundHalfUp(sp[0].box1 + sp[1].box1 + taxableBenefits);   // Form 1040 line 1z
    var nyColumnWages = roundHalfUp(rawSumOf('fedWagesRaw', isNY));               // IT-203 line 1 NY column
    var njWagesTotal = roundHalfUp(rawSumOf('njWages', anySpouse));                     // NJ-1040 line 15
    var njWagesOfNyWorkers = roundHalfUp(rawSumOf('njWages', isNY));              // NJ-COJ line 1 cap
    var fedWagesEach = sp.map(function (s) { return roundHalfUp(s.fedWagesRaw); });

    // ---- Payroll (R02) ----
    var payroll = sp.map(function (s) {
      var p = {};
      p.ss = cents(PR.ssRate * Math.min(s.ssWages, PR.ssBase));
      p.medicare = cents(PR.medicareRate * s.ssWages);
      p.addlWithheld = cents(F.addlMedicareRate * max0(s.ssWages - F.addlMedicareWithholdThreshold));
      p.ny_sdi = 0; p.ny_pfl = 0; p.nj_ui = 0; p.nj_wf = 0; p.nj_tdi = 0; p.nj_fli = 0;
      // State contributions use gross salary: NJ wages include 401(k), section 125 and dependent care
      // salary reductions (R09 sec 4, NJ-EH); NY PFL "gross wages" (R09 sec 4, UNVERIFIED 4); NY DBL is
      // 0.5% capped at $0.60/week, which binds at $120/week (R09 sec 4).
      if (s.workState === 'NY') {
        p.ny_sdi = Math.min(cents(PR.nyDblRate * s.salary), PR.nyDblAnnualMax);
        p.ny_pfl = Math.min(cents(PR.nyPflRate * s.salary), PR.nyPflMax);
      } else if (s.workState === 'NJ') {
        p.nj_ui = cents(PR.njUiRate * Math.min(s.salary, PR.njUiBase));
        p.nj_wf = cents(PR.njWfRate * Math.min(s.salary, PR.njUiBase));
        p.nj_tdi = cents(PR.njTdiRate * Math.min(s.salary, PR.njTdiFliBase));
        p.nj_fli = cents(PR.njFliRate * Math.min(s.salary, PR.njTdiFliBase));
      }
      p.stateContribs = cents(p.ny_sdi + p.ny_pfl + p.nj_ui + p.nj_wf + p.nj_tdi + p.nj_fli);
      p.totalWithheldCents = cents(p.ss + p.medicare + p.addlWithheld + p.stateContribs);
      return p;
    });
    var stateContribs = cents(payroll[0].stateContribs + payroll[1].stateContribs);

    // ---- Federal income (Form 1040 lines 1-11) ----
    var line1a = roundHalfUp(sp[0].box1 + sp[1].box1);
    var line1z = fedWagesTotal;                      // = line 1a + line 1e (line 26 is whole dollars)
    var line2b = roundHalfUp(c.interest), line3a = roundHalfUp(c.qualDiv), line3b = roundHalfUp(c.ordDiv);
    var schD7 = roundHalfUp(c.st), schD15 = roundHalfUp(c.lt), schD16 = schD7 + schD15;
    var line7 = schD16;
    var agi = line1z + line2b + line3b + line7;
    // spec "General rounding rules": totals round the raw sum once.
    var investmentIncome = roundHalfUp(c.interest + c.ordDiv + c.st + c.lt);
    var njLine19 = roundHalfUp(c.st + c.lt);

    // Donation clamp: 60% of AGI (SPEC validation; R05 F1).
    var donationLimit = roundHalfUp(F.charityPctLimit * agi);
    var donations = roundHalfUp(c.donations);
    if (donations > donationLimit) { warn('Donations above 60% of federal AGI; clamped to $' + donationLimit + ' (carryovers not modelled).'); donations = donationLimit; }

    // Schedule A gifts (independent of state taxes): R05 F1, F3.
    var giftWs = { 4: donations, 5: agi, 6: agi * F.charityFloorRate };
    giftWs[7] = roundHalfUp(max0(giftWs[4] - giftWs[6]));
    var fedGifts = giftWs[7];
    var nonItemizerCharity = Math.min(donations, F.nonItemizerCharityMax); // R05 F2

    // ---- EIC (R09 sec 1; R07 sec 5 investment income). Qualifying child (R09 sec 1c, IRC 152(c)(3)):
    // under 19, or under 24 and a full-time student. Spouses assumed 25-64 (spec "Scope and what is not covered"),
    // so the no-child credit applies. ----
    var eicKidsAll = c.deps.filter(function (d) { return d.age < EIC_CHILD_AGE_LIMIT || (d.student && d.age < EIC_STUDENT_AGE_LIMIT); }).length;
    var eicKids = Math.min(3, eicKidsAll);
    var eicInvest = line2b + line3b + max0(line7);
    var fedEic = 0, eicWs = null;
    if (eicInvest <= F.eic.investmentLimit && line1z > 0) {
      eicWs = eicWorksheetA(line1z, agi, eicKids, F.eic);
      fedEic = eicWs[6];
    }

    var ctcKids = c.deps.filter(function (d) { return d.age < F.ctcAgeLimit; }).length;
    var odcDeps = c.deps.length - ctcKids;

    // ---- Withholding / state income tax paid ----
    function rawWithheld(key) {
      var v0 = sp[0].withheld[key], v1 = sp[1].withheld[key];
      if (v0 === null && v1 === null) return null;              // spec "Withholding and balances"
      return (v0 || 0) + (v1 || 0);
    }
    function rounded(x) { return x === null ? null : roundHalfUp(x); }
    var rawNy = rawWithheld('ny'), rawNj = rawWithheld('nj');
    var whFed = rounded(rawWithheld('fed')), whNy = rounded(rawNy), whNj = rounded(rawNj);
    // Schedule A line 5a: one total of state income tax paid (raw cents) + state payroll contributions,
    // rounded once (spec "Withholding and balances"). Blank withholding is replaced by the computed tax.
    function statePaid(nyTax, njTax) {
      var nyP = rawNy === null ? max0(nyTax) : rawNy;
      var njP = rawNj === null ? max0(njTax) : rawNj;
      return { ny: nyP, nj: njP, line5a: roundHalfUp(nyP + njP + stateContribs) };
    }

    var anyNY = sp.some(function (s) { return s.workState === 'NY'; });

    // ------------------------------------------------------------------ NY
    function computeNY(line5a) {
      var d = { applicable: anyNY };
      if (!anyNY) return { d: d, tax: 0 };
      var L = {};
      L['31F'] = agi; L['31NY'] = nyColumnWages;
      var skip = L['31F'] <= 0 || L['31NY'] <= 0;
      var nyGifts = donations;
      if (N.giftsFollowFederalFloorOption && c.opt.ny2026CharityUsesFederalFloor) nyGifts = fedGifts; // R08 Part 2 item 3b
      // IT-196 line 5 = federal Schedule A line 5a, before the federal cap (R09 sec 7).
      var it196 = nyItemized({ fagi: agi, nyagi: agi, incomeTaxes: line5a, realEstate: roundHalfUp(c.propertyTax),
                               mortgage: roundHalfUp(c.mortgage), gifts: nyGifts }, N);
      d.it196 = it196;
      if (skip) {
        L[38] = L[39] = L[40] = L[41] = L[42] = L[43] = L[44] = 0; L[45] = 0; L[46] = 0;
        L[32] = L[33] = L[35] = L[37] = 0;
      } else {
        L[32] = L['31F'];
        L[33] = Math.max(N.stdDeduction, it196.deduction);
        d.itemizes = it196.deduction > N.stdDeduction;
        L[34] = max0(L[32] - L[33]);
        L[35] = c.deps.length * N.dependentExemption;
        L[37] = max0(L[34] - L[35]);
        var t = nyLine38(L[37], L[32], N); d.line38Method = t.method; d.worksheet = t.lines;
        L[38] = t.tax;
        L[39] = nyHouseholdCredit(agi, c.deps.length + 2, N);
        L[40] = max0(L[38] - L[39]);
        // IT-216 (R09 sec 2: 2025; R08 1c: 0 for nonresidents in 2026, N.care null)
        var care = { 14: 0 };
        if (N.care && careKids > 0) {
          var NC = N.care, cap = NC.caps[Math.min(careKids, 5) - 1];
          // Earned income: IT-203 line 1 Federal column per spouse, incl. Form 1040 line 1e (spec "New York nonresident rules", IT-216).
          var nyEarned = fedWagesEach;
          care['3a'] = qualifiedCare;
          if (c.dcfsa > 0) {                               // Worksheet 1 (benefits received)
            var w1 = {};
            w1[7] = Math.min(roundHalfUp(c.dcfsa), qualifiedCare);
            w1[8] = nyEarned[0]; w1[9] = nyEarned[1];
            w1[10] = Math.min(w1[7], w1[8], w1[9]);
            w1[11] = NC.worksheet1PlanMax;
            w1[12] = cap;
            w1[13] = Math.min(w1[10], w1[11]);
            w1[14] = w1[12] - w1[13];
            w1[15] = max0(qualifiedCare - w1[13]);
            w1[16] = w1[14] > 0 ? Math.min(w1[14], w1[15]) : 0;
            care.worksheet1 = w1; care['3b'] = w1[16];
          }
          care[5] = Math.min(care['3a'], cap, care['3b'] === undefined ? Infinity : care['3b']);
          care[6] = nyEarned[0]; care[7] = nyEarned[1];
          care[8] = max0(Math.min(care[5], care[6], care[7]));
          care[9] = agi;
          care[10] = nyCareLine10(care[9], NC);
          care[11] = roundHalfUp(care[8] * care[10]); care[12] = care[11];
          care[13] = nyCareDecimal(L[32], NC);
          care[14] = roundHalfUp(care[12] * care[13]);
        }
        d.it216 = care;
        L[41] = care[14];
        L[42] = max0(L[40] - L[41]);
        // IT-215 for a full-year nonresident (R09 sec 3): line 12 = 30% x federal EIC (whole dollars);
        // Worksheet B line 5 = IT-203 line 38 (no resident / accumulation credits); line 14 = household
        // credit; line 16 = line 12 - min(line 13, line 14), floored at 0 (R09 UNVERIFIED 7).
        var t215 = { 10: fedEic, 11: N.eicRate };
        t215[12] = roundHalfUp(t215[10] * t215[11]);
        t215.wsB = { 1: L[38], 2: 0, 3: 0 }; t215.wsB[4] = 0; t215.wsB[5] = max0(t215.wsB[1] - t215.wsB[4]);
        t215[13] = t215.wsB[5]; t215[14] = L[39];
        t215[15] = Math.min(t215[13], t215[14]);
        t215[16] = max0(t215[12] - t215[15]);
        d.it215 = t215;
        L[43] = t215[16];
        L[44] = max0(L[42] - L[43]);
        L[45] = nyIncomePct(L['31NY'], L['31F']);
        L[46] = roundHalfUp(L[44] * L[45]);
      }
      d.lines = L;
      if (N.provisional) warn('Provisional: NY 2026 forms not yet published; NY 2026 computed from enacted law.');
      return { d: d, tax: L[46], L: L };
    }

    // ------------------------------------------------------------------ NJ
    function computeNJ(ny, fedCareAllowed) {
      var L = {}, d = {};
      L[6] = 2 * J.personalExemption;
      L[10] = c.deps.length * J.dependentExemption;                  // lines 10 + 11 (both $1,500)
      var college = c.deps.filter(function (x) { return x.student && x.age < J.collegeAgeLimit; }).length;
      L[12] = college * J.collegeExemption;
      L[13] = L[6] + L[10] + L[12];
      L[15] = njWagesTotal;                                          // one total, rounded once
      L['16a'] = line2b; L[17] = line3b; L[19] = njLine19;             // R07 sec 7; spec "General rounding rules"
      L[27] = L[15] + L['16a'] + L[17] + L[19];
      L[29] = L[27];
      L[30] = L[13]; L[38] = L[30];
      L[39] = max0(L[29] - L[38]);
      // COJ line 1 (spec "General rounding rules"): NY-column wages, capped at the NJ wages of the NY workers.
      var cojs = [], line1 = 0;
      if (anyNY && ny.L && ny.L['31NY'] > 0) {
        line1 = Math.min(ny.L['31NY'], njWagesOfNyWorkers);
        cojs.push({ line1: line1, box9a: ny.tax, incomeTaxedThere: ny.L['31NY'] });
      }
      d.cojInputs = cojs;
      var pc = njPropertyAndCoj({ line29: L[29], line39: L[39], propertyTax: c.propertyTax, cojs: cojs }, J);
      d.propertyAndCoj = pc;
      L[41] = pc.line41; L[42] = pc.line42; L[43] = pc.line43; L[44] = pc.line44;
      L[45] = L[43] - L[44];
      L[50] = max0(L[45]);
      L[54] = L[50];
      L[56] = pc.line56;
      // spec "New Jersey resident rules": 40% of the federal EIC. The flat no-child amount is only for filers who
      // fail the federal age test, which spouses aged 25 to 64 never do.
      L[58] = roundHalfUp(J.eitcRate * fedEic);
      var careTier = tierLookup(L[42], J.careTiers, 'pct');
      L[64] = roundHalfUp(careTier * fedCareAllowed);
      var njKids = c.deps.filter(function (x) { return x.age <= J.ctcMaxAge; }).length;
      L[65] = njKids * tierLookup(L[42], J.ctcTiers, 'amt');
      d.lines = L; d.cojLine1 = Math.min(line1, L[29]);
      var total = L[54] - L[56] - L[58] - L[64] - L[65];
      return { d: d, L: L, total: total };
    }

    // ------------------------------------------------------------------ Federal
    function computeFed(paid) {
      var d = {}, A = {};
      // Schedule A
      A['5a'] = paid.line5a; A['5b'] = roundHalfUp(c.propertyTax); A['5d'] = A['5a'] + A['5b'];
      A['5e'] = saltLimit(A['5d'], agi, F); A[7] = A['5e'];
      A[10] = roundHalfUp(c.mortgage);
      A.gifts = fedGifts; A.giftWorksheet = giftWs;
      A.total = A[7] + A[10] + A.gifts;
      var itemized = A.total, lim = null;
      if (F.itemizedLimitation) {                                     // R01 sec 5 line 18 worksheet
        lim = { 1: A.total, 2: agi, 3: 0 }; lim[4] = lim[2] - lim[3]; lim[5] = F.itemizedLimitation.threshold;
        lim[6] = lim[4] - lim[5];
        if (lim[6] > 0) {
          lim[7] = Math.min(lim[1], lim[6]); lim[8] = lim[7] * F.itemizedLimitation.rate;
          lim[9] = roundHalfUp(lim[1] - lim[8]); itemized = lim[9];
        }
      }
      A.limitation = lim; A.itemized = itemized;
      var stdSide = F.stdDeduction + nonItemizerCharity;
      var itemizes = itemized > stdSide;
      var deduction = itemizes ? itemized : stdSide;
      var ti = max0(agi - deduction);
      d.scheduleA = A; d.itemizes = itemizes; d.stdSide = stdSide; d.deduction = deduction; d.ti = ti;

      // Line 16
      var useQ = line3a > 0 || (schD15 > 0 && schD16 > 0);
      var q = null, line16;
      if (useQ) {
        var schDLine3 = (schD15 > 0 && schD16 > 0) ? Math.min(schD15, schD16) : 0;
        q = qdcgtWorksheet(ti, line3a, schDLine3, F); line16 = q[25];
      } else {
        line16 = fedTax(ti, F);
      }
      d.qdcgt = q; d.line16 = line16;

      // Form 6251 (R07 sec 4). Line 2a (R09 sec 5): Schedule A line 7 (post-SALT-cap, before the 2026
      // section 68 reduction) if itemizing, else Form 1040 line 12e only; line 12f (non-itemizer
      // charity) is not added back. No line restores the rest of the section 68 cut (R09 UNVERIFIED 6).
      var M = {}, AM = F.amt;
      M['1b'] = agi - deduction;
      M['2a'] = itemizes ? A[7] : F.stdDeduction;
      M[4] = M['1b'] + M['2a'];
      var ex = { 1: AM.exemption, 4: max0(M[4] - AM.phaseoutStart) }; ex[5] = ex[4] * AM.phaseoutRate; ex[6] = max0(ex[1] - ex[5]);
      M[5] = roundHalfUp(ex[6]);
      M[6] = max0(M[4] - M[5]);
      if (M[6] === 0) { M[7] = 0; }
      else if (useQ) {
        var T = {};
        T[12] = M[6]; T[13] = q[4]; T[14] = 0; T[15] = T[13]; T[16] = Math.min(T[12], T[15]); T[17] = T[12] - T[16];
        T[18] = roundHalfUp(amt2628(T[17], AM)); T[19] = F.qdcgt.zeroMax; T[20] = q[5]; T[21] = max0(T[19] - T[20]);
        T[22] = Math.min(T[12], T[13]); T[23] = Math.min(T[21], T[22]); T[24] = T[22] - T[23];
        T[25] = F.qdcgt.fifteenMax; T[26] = T[21]; T[27] = q[5]; T[28] = T[26] + T[27]; T[29] = max0(T[25] - T[28]);
        T[30] = Math.min(T[24], T[29]); T[31] = roundHalfUp(T[30] * 0.15); T[32] = T[23] + T[30];
        T[34] = 0; if (T[32] !== T[12]) { T[33] = T[22] - T[32]; T[34] = roundHalfUp(T[33] * 0.20); }
        T[38] = T[18] + T[31] + T[34]; T[39] = roundHalfUp(amt2628(T[12], AM)); T[40] = Math.min(T[38], T[39]);
        M.partIII = T; M[7] = T[40];
      } else {
        M[7] = roundHalfUp(amt2628(M[6], AM));
      }
      M.exemptionWorksheet = ex;
      M[9] = M[7]; M[10] = line16; M[11] = max0(M[9] - M[10]);
      d.form6251 = M;
      var amt = M[11];
      var line18 = line16 + amt;

      // Form 2441 (R08 1a)
      var C = {}, careAllowed = 0;
      if (careKids > 0) {
        var cap = careKids >= 2 ? F.care.expenseCap2 : F.care.expenseCap1;
        if (p3) {                                           // R09 sec 10 lines 27-31
          p3[27] = cap; p3[28] = p3[24] + p3[25]; p3[29] = p3[27] - p3[28];
          p3[30] = max0(qualifiedCare - p3[28]);
          p3[31] = p3[29] > 0 ? Math.min(p3[29], p3[30]) : 0;
          C[3] = p3[31];
        } else {
          C[3] = Math.min(qualifiedCare, cap);
        }
        // spec "Federal rules", Form 2441 Part II: each spouse's share of Form 1040 line 1z (box 1 plus line 26 benefits).
        C[4] = fedWagesEach[0];
        C[5] = fedWagesEach[1];
        C[6] = Math.min(C[3], C[4], C[5]); C[7] = agi;
        C[8] = careRatePoints(agi, F.care) / 100;
        C[9] = roundHalfUp(C[6] * C[8]); C[10] = line18;
        C[11] = Math.min(C[9], C[10]); careAllowed = C[11];
      }
      d.form2441 = C; d.form2441PartIII = p3;

      // Form 8959 (R02 sec 2); line 7 also feeds Schedule 8812 line 21.
      var W = {}; W[1] = roundHalfUp(sp[0].ssWages + sp[1].ssWages); W[4] = W[1]; W[5] = F.addlMedicareThreshold;
      W[6] = max0(W[4] - W[5]); W[7] = roundHalfUp(W[6] * F.addlMedicareRate);
      W.withheld = roundHalfUp(payroll[0].addlWithheld + payroll[1].addlWithheld);
      d.form8959 = W;

      // Schedule 8812 (R01 sec 3)
      var S = {};
      S[3] = agi; S[4] = ctcKids; S[5] = S[4] * F.ctcPerChild; S[6] = odcDeps; S[7] = S[6] * F.odcPerDependent;
      S[8] = S[5] + S[7]; S[9] = F.ctcPhaseoutThreshold;
      S[10] = max0(S[3] - S[9]); if (S[10] > 0) S[10] = Math.ceil(S[10] / F.ctcPhaseoutStep) * F.ctcPhaseoutStep;
      S[11] = S[10] * F.ctcPhaseoutRate; S[12] = max0(S[8] - S[11]);
      S[13] = max0(line18 - careAllowed);
      S[14] = Math.min(S[12], S[13]);
      var actc = 0;
      S['16a'] = S[12] - S[14]; S['16b'] = S[4] * F.actcMaxPerChild;
      if (S['16a'] > 0 && S['16b'] > 0) {
        S[17] = Math.min(S['16a'], S['16b']); S['18a'] = line1z;
        S[19] = max0(S['18a'] - F.actcEarnedFloor); S[20] = roundHalfUp(S[19] * F.actcEarnedRate);
        if (S['16b'] < F.actcPartIIBThreshold || S[20] >= S[17]) { S[27] = Math.min(S[17], S[20]); }
        else {
          // spec "Federal rules", Schedule 8812 Part II-B: I8812 Additional Medicare Tax and RRTA Tax Worksheet. Box 6 includes the
          // Additional Medicare withheld (line 2); add Form 8959 line 7 (line 3), subtract line 22 (line 5).
          // spec "Federal rules", Schedule 8812 line 21: W-2 cent amounts per spouse; only the line 21 total is rounded to dollars.
          var amw = {};
          amw[1] = cents(payroll[0].ss + payroll[1].ss);
          amw[2] = cents(payroll[0].medicare + payroll[0].addlWithheld + payroll[1].medicare + payroll[1].addlWithheld);
          amw[3] = W[7]; amw[5] = cents(payroll[0].addlWithheld + payroll[1].addlWithheld);
          amw[4] = cents(amw[1] + amw[2] + amw[3]); amw[6] = cents(amw[4] - amw[5]);
          S.addlMedicareWorksheet = amw;
          S[21] = roundHalfUp(amw[6]);
          S[22] = 0; S[23] = S[21] + S[22]; S[24] = fedEic; S[25] = max0(S[23] - S[24]);
          S[26] = Math.max(S[20], S[25]); S[27] = Math.min(S[17], S[26]);
        }
        actc = S[27];
      }
      d.schedule8812 = S;
      var ctcUsed = S[14];

      // Form 8960 (R07 sec 3)
      var Nn = { 1: line2b, 2: line3b, '5a': line7 }; Nn[8] = Nn[1] + Nn[2] + Nn['5a'];
      // Line 9b (R09 sec 8): state income tax "properly deducted" = the income-tax share of the capped
      // SALT deduction (Schedule A line 7 x 5a / 5d), allocated by NII / AGI; non-itemizers 0. 2026: the
      // Lines 9 and 10 Section 68 Limitation Worksheet removes its share of the section 68 reduction.
      Nn['9b'] = 0;
      if (itemizes && c.opt.niitStateTaxAllocation === 'prorate' && agi > 0 && A['5d'] > 0) {
        var deductedIncomeTax = A[7] * (A['5a'] / A['5d']);
        var allocable = deductedIncomeTax * Nn[8] / agi;
        if (lim && lim[8] > 0) {
          var s68 = { 6: allocable, 7: A.total, 9: lim[8] };
          s68[10] = roundHalfUp(s68[6] / s68[7], 3);       // "rounded to at least three places"
          s68[11] = s68[9] * s68[10];
          s68[12] = s68[6] - s68[11];
          Nn.section68Worksheet = s68; allocable = s68[12];
        }
        Nn['9b'] = max0(roundHalfUp(allocable));
      }
      Nn[11] = Nn['9b']; Nn[12] = max0(Nn[8] - Nn[11]); Nn[13] = agi; Nn[14] = F.niitThreshold;
      Nn[15] = max0(Nn[13] - Nn[14]); Nn[16] = Math.min(Nn[12], Nn[15]); Nn[17] = roundHalfUp(Nn[16] * F.niitRate);
      d.form8960 = Nn;

      var line22 = max0(line18 - careAllowed - ctcUsed);
      var total = line22 + Nn[17] + W[7] - actc - fedEic;
      d.line18 = line18; d.line22 = line22;
      return {
        d: d, ti: ti, line16: line16, amt: amt, careAllowed: careAllowed, ctcUsed: ctcUsed, actc: actc,
        niit: Nn[17], addl: W[7], addlWithheld: W.withheld, total: total, itemizes: itemizes,
        stdSide: stdSide, itemized: itemized, salt: A[7]
      };
    }

    // ---- Fixed-point iteration: federal SALT depends on state tax; NJ care credit depends on
    // the federal credit allowed; NY IT-196 line 5 depends on state tax paid. ----
    var ny = null, nj = null, fed = null, prevKey = null, iterations = 0;
    var careGuess = 0;
    var paid = statePaid(0, 0);
    for (var it = 0; it < 50; it++) {
      iterations = it + 1;
      ny = computeNY(paid.line5a);
      nj = computeNJ(ny, careGuess);
      paid = statePaid(ny.tax, nj.total);
      fed = computeFed(paid);
      careGuess = fed.careAllowed;
      var key = [ny.tax, nj.total, fed.total, fed.careAllowed, paid.line5a].join('|');
      if (key === prevKey) break;
      prevKey = key;
      if (it === 49) warn('Federal / state interaction did not converge.');
    }

    // ---- Assemble values ----
    var v = {};
    v.fed_wages = line1z;
    v.fed_agi = agi;
    v.fed_std_deduction = fed.stdSide;
    v.fed_salt_deduction = fed.salt;
    // spec "Outputs" (fed_charity_deduction): the donation amount actually deducted.
    v.fed_charity_deduction = fed.itemizes ? fedGifts : nonItemizerCharity;
    v.fed_itemized_total = fed.itemized;
    v.fed_itemizes = fed.itemizes;
    v.fed_taxable_income = fed.ti;
    v.fed_regular_tax = fed.line16;
    v.fed_amt = fed.amt;
    v.fed_care_credit = fed.careAllowed;
    v.fed_ctc_nonrefundable = fed.ctcUsed;
    v.fed_actc = fed.actc;
    v.fed_eitc = fedEic;
    v.fed_niit = fed.niit;
    v.fed_addl_medicare = fed.addl;
    v.fed_addl_medicare_withheld = fed.addlWithheld;
    v.fed_total_tax = fed.total;
    v.fed_withheld = whFed === null ? max0(fed.total - fed.addlWithheld) : whFed;
    v.fed_balance = v.fed_total_tax - v.fed_withheld - v.fed_addl_medicare_withheld;

    var sfx = ['_a', '_b'], ptotal = 0;
    payroll.forEach(function (p, i) {
      var items = { ss: p.ss, medicare: p.medicare, ny_sdi: p.ny_sdi, ny_pfl: p.ny_pfl,
                    nj_ui: cents(p.nj_ui + p.nj_wf), nj_tdi: p.nj_tdi, nj_fli: p.nj_fli };
      Object.keys(items).forEach(function (k) { var r = roundHalfUp(items[k]); v[k + sfx[i]] = r; ptotal += r; });
    });
    v.payroll_total = ptotal;

    var NL = ny.L || {};
    if (anyNY) {
      v.ny_federal_agi = NL['31F'];
      v.ny_source_income = NL['31NY'];
      v.ny_deduction = NL[33];
      v.ny_itemizes = !!ny.d.itemizes;
      v.ny_exemptions = NL[35];
      v.ny_taxable_income = NL[37];
      v.ny_tax_before_credits = NL[38];
      v.ny_credits = NL[38] - NL[44];
      v.ny_base_tax = NL[44];
      v.ny_income_pct = NL[45];
      v.ny_tax = NL[46];
      v.ny_withheld = whNy === null ? max0(v.ny_tax) : whNy;
      v.ny_balance = v.ny_tax - v.ny_withheld;
    } else {
      ['ny_federal_agi', 'ny_source_income', 'ny_deduction', 'ny_exemptions', 'ny_taxable_income', 'ny_tax_before_credits',
       'ny_credits', 'ny_base_tax', 'ny_income_pct', 'ny_tax', 'ny_withheld', 'ny_balance'].forEach(function (k) { v[k] = 0; });
      v.ny_itemizes = false;
      if (whNy !== null && whNy > 0) warn('NY withholding entered but neither spouse works in NY; NY amounts shown as 0.');
    }

    var JL = nj.L;
    v.nj_gross_income = JL[29];
    v.nj_exemptions = JL[13];
    v.nj_property_deduction = JL[41];
    v.nj_uses_property_deduction = nj.d.propertyAndCoj.useDeduction;
    v.nj_taxable_income = JL[42];
    v.nj_tax_before_credits = JL[43];
    v.nj_coj_credit = JL[44];
    v.nj_property_credit = JL[56];
    v.nj_ctc = JL[65];
    v.nj_eitc = JL[58];
    v.nj_care_credit = JL[64];
    v.nj_total_tax = nj.total;
    v.nj_withheld = whNj === null ? max0(nj.total) : whNj;
    v.nj_balance = v.nj_total_tax - v.nj_withheld;

    // spec "Outputs": income tagged by state
    // spec "Outputs": display only, each round(own raw amount).
    sp.forEach(function (s, i) {
      v['fed_wages' + sfx[i]] = fedWagesEach[i];
      v['ny_source_wages' + sfx[i]] = isNY(s) ? fedWagesEach[i] : 0;
      v['nj_wages' + sfx[i]] = roundHalfUp(s.njWages);
    });
    v.investment_income = investmentIncome;
    v.nj_income_taxed_by_ny = nj.d.cojInputs.length ? nj.d.cojLine1 : 0;
    // spec "Outputs": counted payroll HSA after both clamps; per spouse display only, total = round(raw sum).
    v.hsa_a = roundHalfUp(sp[0].hsa);
    v.hsa_b = roundHalfUp(sp[1].hsa);
    v.hsa_total = roundHalfUp(sp[0].hsa + sp[1].hsa);
    // spec "Outputs": counted health FSA after the salary clamp, mirroring the HSA keys.
    v.health_fsa_a = roundHalfUp(sp[0].healthFsa);
    v.health_fsa_b = roundHalfUp(sp[1].healthFsa);
    v.health_fsa_total = roundHalfUp(sp[0].healthFsa + sp[1].healthFsa);

    v.total_tax = v.fed_total_tax + v.payroll_total + v.ny_tax + v.nj_total_tax;
    v.gross_income = roundHalfUp(sp[0].salary + sp[1].salary + c.interest + c.ordDiv + c.st + c.lt);
    v.effective_rate = v.gross_income > 0 ? r4(v.total_tax / v.gross_income) : 0;
    // Grouped per spouse so the float sum is the same when the spouses are swapped (spec "Invariants").
    var pretax = (sp[0].k401 + sp[0].health + sp[0].healthFsa + sp[0].hsa) +
                 (sp[1].k401 + sp[1].health + sp[1].healthFsa + sp[1].hsa) + c.dcfsa;
    v.take_home = roundHalfUp(v.gross_income - v.total_tax - pretax);

    var detail = {
      year: year, iterations: iterations,
      wages: sp.map(function (s) { return { workState: s.workState, salary: s.salary, box1: s.box1, ssMedicareWages: s.ssWages, njWages: s.njWages, taxableDcfsa: s.taxableBenefits }; }),
      payroll: payroll,
      federal: Object.assign({ line1z: line1z, line2b: line2b, line3a: line3a, line3b: line3b, line7: line7, agi: agi,
                               donationsAllowed: donations, eic: { kids: eicKids, qualifyingChildren: eicKidsAll, investmentIncome: eicInvest, worksheetA: eicWs, credit: fedEic } }, fed.d),
      stateIncomeTaxPaid: paid,
      ny: ny.d, nj: nj.d
    };
    // Present only when an HSA was entered, so households without one keep the same detail as before HSA was added.
    if (c.hsaInfo.anyEntered) {
      detail.hsa = { coverage: c.hsaInfo.coverage, limits: c.hsaInfo.limits, spouses: c.hsaInfo.spouses.map(function (x) {
        return { entered: x.entered, age55: x.age55, afterNoSalaryRule: x.c, catchUpPart: x.k, basePart: x.b,
                 afterLegalLimit: x.allowed, afterSalaryClamp: x.afterSalaryClamp };
      }) };
    }
    return { values: v, warnings: warnings, detail: detail, _donations: donations };
  }

  function computeTaxes(input) {
    var res = computeCore(input);
    var saving = 0;
    if (res._donations > 0) {
      var copy = JSON.parse(JSON.stringify(input));
      copy.donations = 0;
      saving = computeCore(copy).values.total_tax - res.values.total_tax;
    }
    res.values.donation_savings = saving;
    delete res._donations;
    return res;
  }

  var api = {
    computeTaxes: computeTaxes,
    PARAMS: PARAMS,
    _internal: {
      roundHalfUp: roundHalfUp, fedTableTax: fedTableTax, fedTax: fedTax, fedTcw: fedTcw, qdcgtWorksheet: qdcgtWorksheet,
      saltLimit: saltLimit, careRatePoints: careRatePoints, eicTable: eicTable, eicWorksheetA: eicWorksheetA,
      nyTableTax: nyTableTax, nyLine38: nyLine38, nyHouseholdCredit: nyHouseholdCredit, nyIncomePct: nyIncomePct,
      nyItemized: nyItemized, nyCareDecimal: nyCareDecimal, nyCareLine10: nyCareLine10,
      njTax: njTax, njCojSchedule: njCojSchedule, njPropertyAndCoj: njPropertyAndCoj, tierLookup: tierLookup
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.TaxEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
