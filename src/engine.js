/*
 * Tax calculation engine: married filing jointly, full-year New Jersey residents,
 * working in New York and/or New Jersey. Tax years 2025 and 2026; 2027 for the next-year plan (spec 18).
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
    if (!isFinite(s + s * 1e-14)) return x;   // SS 16: near the largest double x is already whole; never round it to Infinity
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
        tableLimit: 100000,          // R01 sec 1 "Which method" (I1040-25 line 16); R14 S4, Table 2: same for every status
        // R01 sec 3 (Schedule 8812 2025); R14 Table 6: same for every status
        ctcPerChild: 2200, ctcAgeLimit: 17, odcPerDependent: 500,
        ctcPhaseoutStep: 1000, ctcPhaseoutRate: 0.05,
        actcMaxPerChild: 1700, actcEarnedFloor: 2500, actcEarnedRate: 0.15, actcPartIIBThreshold: 5100,
        // R01 sec 4 and R08 Part 2 item 2 (IRC 164(b)(7)); R14 Table 5: 30% for every status
        saltPhaseRate: 0.30,
        // R05 F1 (60% cash limit), F3 (no floor in 2025); R14 Table 5: 60% of own AGI for every status
        charityPctLimit: 0.60, charityFloorRate: 0,
        itemizedLimitation: null,    // R01 sec 5 / R05 F4: IRC 68 applies only after 2025 (R14 Table 5)
        // R08 1a (Form 2441 2025): 35% minus 1 point per $2,000 (or part) over $15,000, floor 20%
        // (R14 S12, Table 7: one table for every status). Second step by status in byStatus.care.
        care: { expenseCap1: 3000, expenseCap2: 6000, childAgeLimit: 13,
                basePoints: 35, s1Start: 15000, s1Width: 2000, s1MaxPoints: 15 },
        // R09 sec 10 line 21 (I2441-25: "Enter $5,000"): plan clamp (spec check 2), every status (R14 Table 7)
        dcfsaLimit: 5000,
        scholarshipCreditMax: null,   // spec 24.1; R11 sec 1: 25F applies to "taxable years ending after December 31, 2026"
        // R09 sec 1a (RP24-40 sec .06; IRC 32(b)(1) statutory percentages), index = qualifying children 0..3.
        // R14 Table 8: rates, amounts and investment limit are the same for every status; phase-outs in byStatus.
        eic: { creditPct: [0.0765, 0.34, 0.40, 0.45], phaseoutPct: [0.0765, 0.1598, 0.2106, 0.2106],
               maxCredit: [649, 4328, 7152, 8046], earnedAmount: [8490, 12730, 17880, 17880],
               investmentLimit: 11950, band: 50 },
        // R07 sec 4 (RP24-40 sec 3.11; F6251-25; I6251-25); R14 Table 9: 25% for every status
        amt: { phaseoutRate: 0.25 },
        // R25 rule item 7: no section 68 limitation in 2018-2025, so Form 6251 line 3 has nothing to remove.
        amtRemovesItemizedLimitation: false,
        // R07 sec 3 / R01 sec 10 (IRC 1411)
        niitRate: 0.038,
        // R02 sec 2 (Form 8959; Pub 15); R14 Table 10: the 200,000 withholding trigger is the same for every status
        addlMedicareRate: 0.009, addlMedicareWithholdThreshold: 200000,
        // Filing-status amounts and rule flags (draft spec sections 6, 14.1). The group-level joint
        // aliases (PARAMS[y].fed.brackets, ...) are set from byStatus.joint below the PARAMS literal.
        byStatus: {
          joint: {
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
            stdDeduction: 31500,         // R01 sec 2 (RP25-32 sec 3.01, OBBBA)
            ctcPhaseoutThreshold: 400000, // R01 sec 3 (Schedule 8812 2025)
            // R01 sec 4 and R08 Part 2 item 2 (IRC 164(b)(7))
            saltCap: 40000, saltThreshold: 500000, saltFloor: 10000, saltHalveAfterWorksheet: false,
            nonItemizerCharityMax: 0,    // R05 F2 (no non-itemizer deduction in 2025)
            care: { s2Start: null, s2Width: null, s2MaxPoints: 0 },   // R08 1a: no second step in 2025
            // R08 1a, R09 sec 10: credit allowed; Part II line 5 and Part III line 19 = spouse's earned income
            careCreditAllowed: true, form2441Line5: 'spouse', form2441Line19: 'spouse',
            dcfsaExclusion: 5000,        // R09 sec 10 line 21 (I2441-25: "Enter $5,000")
            // R09 sec 1a (RP24-40 sec .06), MFJ phase-out amounts
            eicAllowed: true,
            eic: { phaseoutStart: [17730, 30470, 30470, 30470], phaseoutEnd: [26214, 57554, 64430, 68675] },
            // R07 sec 4 (RP24-40 sec 3.11; F6251-25; I6251-25)
            amt: { exemption: 137000, phaseoutStart: 1252700, breakpoint: 239100, sub28: 4782, addBackZeroPoint: null },
            // R07 sec 1 (RP24-40 sec 3.03; QDCGT lines 6 and 13)
            qdcgt: { zeroMax: 96700, fifteenMax: 600050 },
            niitThreshold: 250000,           // R07 sec 3 / R01 sec 10 (IRC 1411)
            addlMedicareThreshold: 250000    // R02 sec 2 (Form 8959)
          },
          single: {
            // R14 S1 Table 3 (RP24-40 sec 2.01), Table 1; bases at each start per R14 Table 1 note
            brackets: [
              { over: 0, base: 0, rate: 0.10 },
              { over: 11925, base: 1192.50, rate: 0.12 },
              { over: 48475, base: 5578.50, rate: 0.22 },
              { over: 103350, base: 17651, rate: 0.24 },
              { over: 197300, base: 40199, rate: 0.32 },
              { over: 250525, base: 57231, rate: 0.35 },
              { over: 626350, base: 188769.75, rate: 0.37 }
            ],
            // R14 S4 Tax Computation Worksheet section A, Table 2
            tcw: [
              { upTo: 103350, rate: 0.22, sub: 5086.00 },
              { upTo: 197300, rate: 0.24, sub: 7153.00 },
              { upTo: 250525, rate: 0.32, sub: 22937.00 },
              { upTo: 626350, rate: 0.35, sub: 30452.75 },
              { upTo: Infinity, rate: 0.37, sub: 42979.75 }
            ],
            stdDeduction: 15750,             // R14 S2 sec 3.01, Table 3
            ctcPhaseoutThreshold: 200000,    // R14 S11 line 9, S26, Table 6
            saltCap: 40000, saltThreshold: 500000, saltFloor: 10000, saltHalveAfterWorksheet: false, // R14 S9, S30, Table 5
            nonItemizerCharityMax: 0,        // R05 F2: none in 2025
            care: { s2Start: null, s2Width: null, s2MaxPoints: 0 },   // R14 S12, Table 7: one 2025 table
            careCreditAllowed: true, form2441Line5: 'own', form2441Line19: 'own',   // R14 S12 form line 5, Table 7
            dcfsaExclusion: 5000,            // R14 S12, Table 7
            eicAllowed: true,                // R14 S27, Table 8
            eic: { phaseoutStart: [10620, 23350, 23350, 23350], phaseoutEnd: [19104, 50434, 57310, 61555] }, // R14 S1 2.06, Table 8
            amt: { exemption: 88100, phaseoutStart: 626350, breakpoint: 239100, sub28: 4782, addBackZeroPoint: null }, // R14 S1 2.11, S14, Table 9
            qdcgt: { zeroMax: 48350, fifteenMax: 533400 },   // R14 S1 2.03, S4, Table 4
            niitThreshold: 200000,           // R14 S17, S32 1411(b), Table 10
            addlMedicareThreshold: 200000    // R14 S16, S32 3101(b)(2), Table 10
          },
          hoh: {
            // R14 S1 Table 2 (RP24-40 sec 2.01), Table 1
            brackets: [
              { over: 0, base: 0, rate: 0.10 },
              { over: 17000, base: 1700, rate: 0.12 },
              { over: 64850, base: 7442, rate: 0.22 },
              { over: 103350, base: 15912, rate: 0.24 },
              { over: 197300, base: 38460, rate: 0.32 },
              { over: 250500, base: 55484, rate: 0.35 },
              { over: 626350, base: 187031.50, rate: 0.37 }
            ],
            // R14 S4 Tax Computation Worksheet section D, Table 2
            tcw: [
              { upTo: 103350, rate: 0.22, sub: 6825.00 },
              { upTo: 197300, rate: 0.24, sub: 8892.00 },
              { upTo: 250500, rate: 0.32, sub: 24676.00 },
              { upTo: 626350, rate: 0.35, sub: 32191.00 },
              { upTo: Infinity, rate: 0.37, sub: 44718.00 }
            ],
            stdDeduction: 23625,             // R14 S2 sec 3.01, Table 3
            ctcPhaseoutThreshold: 200000,    // R14 S11, Table 6
            saltCap: 40000, saltThreshold: 500000, saltFloor: 10000, saltHalveAfterWorksheet: false, // R14 S9, Table 5
            nonItemizerCharityMax: 0,        // R05 F2
            care: { s2Start: null, s2Width: null, s2MaxPoints: 0 },   // R14 S12, Table 7
            careCreditAllowed: true, form2441Line5: 'own', form2441Line19: 'own',   // R14 S12, Table 7
            dcfsaExclusion: 5000,            // R14 S12, Table 7
            eicAllowed: true,                // R14 S27, Table 8
            eic: { phaseoutStart: [10620, 23350, 23350, 23350], phaseoutEnd: [19104, 50434, 57310, 61555] }, // R14 Table 8 (single column)
            // R14 S1 2.11, S14, Table 9: single values; Part III lines 19 / 25 use the hoh qdcgt amounts below
            amt: { exemption: 88100, phaseoutStart: 626350, breakpoint: 239100, sub28: 4782, addBackZeroPoint: null },
            qdcgt: { zeroMax: 64750, fifteenMax: 566700 },   // R14 S1 2.03, S4, S14, Table 4
            niitThreshold: 200000,           // R14 S17, Table 10
            addlMedicareThreshold: 200000    // R14 S16, Table 10
          },
          separate: {
            // R14 S1 Table 4 (RP24-40 sec 2.01), Table 1
            brackets: [
              { over: 0, base: 0, rate: 0.10 },
              { over: 11925, base: 1192.50, rate: 0.12 },
              { over: 48475, base: 5578.50, rate: 0.22 },
              { over: 103350, base: 17651, rate: 0.24 },
              { over: 197300, base: 40199, rate: 0.32 },
              { over: 250525, base: 57231, rate: 0.35 },
              { over: 375800, base: 101077.25, rate: 0.37 }
            ],
            // R14 S4 Tax Computation Worksheet section C, Table 2
            tcw: [
              { upTo: 103350, rate: 0.22, sub: 5086.00 },
              { upTo: 197300, rate: 0.24, sub: 7153.00 },
              { upTo: 250525, rate: 0.32, sub: 22937.00 },
              { upTo: 375800, rate: 0.35, sub: 30452.75 },
              { upTo: Infinity, rate: 0.37, sub: 37968.75 }
            ],
            stdDeduction: 15750,             // R14 S2 sec 3.01, Table 3 (0 when both itemize: pair rule, S29 63(c)(6))
            ctcPhaseoutThreshold: 200000,    // R14 S11, Table 6
            // R14 S9, S30 164(b)(6)-(7), Table 5: worksheet with the full cap and floor, half threshold, then halved
            saltCap: 40000, saltThreshold: 250000, saltFloor: 10000, saltHalveAfterWorksheet: true,
            nonItemizerCharityMax: 0,        // R05 F2
            care: { s2Start: null, s2Width: null, s2MaxPoints: 0 },
            // R14 S12, S25 21(e), Table 7: no credit (lived together); Part III line 19 = other spouse's earned income
            careCreditAllowed: false, form2441Line5: 'own', form2441Line19: 'otherSpouse',
            dcfsaExclusion: 2500,            // R14 S12, S25 129, Table 7
            eicAllowed: false,               // R14 S27 32(d), Table 8 (lived together)
            eic: { phaseoutStart: [10620, 23350, 23350, 23350], phaseoutEnd: [19104, 50434, 57310, 61555] }, // unused (eicAllowed false)
            // R14 S1 2.11, S14 line 4, S28 55(d), Table 9: add-back above the zero point, capped at the exemption
            amt: { exemption: 68500, phaseoutStart: 626350, breakpoint: 119550, sub28: 2391, addBackZeroPoint: 900350 },
            qdcgt: { zeroMax: 48350, fifteenMax: 300000 },   // R14 S1 2.03, S4, Table 4
            niitThreshold: 125000,           // R14 S17, S32 1411(b), Table 10
            addlMedicareThreshold: 125000    // R14 S16, S32 3101(b)(2), Table 10
          }
        }
      },
      payroll: {
        // R02 sec 1, 2
        ssRate: 0.062, ssBase: 176100, medicareRate: 0.0145,
        // R33 A1: yearly maximum Social Security per person, E22 (IW2-25) "should not exceed $10,918.20 ($176,100 x 6.2%)",
        // E7 (I1040-25) "in excess of $10,918.20"; spec section 17.4
        ssMaxTax: 10918.20,
        // R02 sec 4 / R09 sec 4: DBL 0.5% capped $0.60/week x 52 = $31.20; PFL 0.388% of gross wages, max $354.53
        nyDblRate: 0.005, nyDblAnnualMax: 31.20, nyPflRate: 0.00388, nyPflMax: 354.53,
        // R02 sec 3: NJ worker rates and wage bases
        njUiRate: 0.003825, njWfRate: 0.000425, njUiBase: 43300,
        njTdiRate: 0.0023, njFliRate: 0.0033, njTdiFliBase: 165400
      },
      ny: {
        tableTiLimit: 65000, worksheetAgi: 107650,   // R03 2.1 (IT-203-I p.39); R16 sec 2.1: every status
        phaseInWidth: 50000, ws6Agi: 25000000, ws6Rate: 0.109,   // R03 3.1; R16 sec 2.3: every status
        dependentExemption: 1000,                        // R03 sec 4; R16 sec 3: every status
        eicRate: 0.30,                                   // R09 sec 3 IT-215 line 11; R16 sec 5: every status
        // R09 sec 2: IT-216 (2025), nonresidents allowed. Tables verbatim from IT-216-I (2025) pp.5, 7
        // (tests/oracle-data/it216-2025.json). Rows are [but not over, decimal]; "over" = previous row.
        // standalone false: the IT-216 credit (606(c)), nonresidents included (R18 S17 606(c)(1) "before January first,
        // two thousand twenty-six"; NY residents draft section 14.1 care.standalone).
        care: { standalone: false, caps: [3000, 6000, 7500, 8500, 9000], childAgeLimit: 13, worksheet1PlanMax: 5000,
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
        // R03 sec 5 (IT-196-I 2025 p.18-21); R16 sec 3: rate and share are the same for every status
        itemized: { peaseRate: 0.03, peaseMaxShare: 0.80 },
        giftsFollowFederalFloorOption: false,            // R08 Part 2 item 3b applies to 2026 only
        provisional: false,
        // R18 S6 lines 1-9, S7 line 6 ("Round down ... to the nearest $1,000"), S16 606(c-1)(1-a) "aged three or younger",
        // S25: IT-213 (residents only). Threshold by status in byStatus.escc.
        escc: { youngChild: 1000, youngMaxAge: 3, olderChild: 330, olderMaxAge: 16, rate: 0.0165, agiStep: 1000 },
        it112rDecimals: 4,                               // R18 S13 line 26 (IT-112-R-I 2025: four decimal places)
        // Filing-status amounts and rule flags (draft spec sections 8, 14.2); joint aliases set below PARAMS.
        byStatus: {
          joint: {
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
            tableUsesPublishedBases: false,              // R03 3.3: MFJ table cells use unrounded running sums
            // R03 3.1 (IT-203-I pp.41-42), MFJ worksheets 1 to 6
            wsFirstNumber: 1,
            ws1: { flatRate: 0.055, start: 107650, stop: 157650, tiMax: 161550 },
            wsHigh: [
              { tiOver: 161550, agiOver: 161550, rb: 333, ib: 807 },
              { tiOver: 323200, agiOver: 323200, rb: 1140, ib: 2747 },
              { tiOver: 2155350, agiOver: 2155350, rb: 3887, ib: 60350 },
              { tiOver: 5000000, agiOver: 5000000, rb: 64237, ib: 32500 }
            ],
            stdDeduction: 16050,                         // R03 sec 4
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
            householdSizePlus: 2, householdCreditUsesBothSpouses: false,   // R09 sec 3: dependents + 2, joint AGI
            itemized: { peaseThreshold: 408850, ws3Threshold: 200000 },    // R03 sec 5 (IT-196-I 2025 p.18-21)
            it216Allowed: true, it216Line7: 'spouse',     // R09 sec 2: IT-216 line 7 = spouse's earned income
            escc: { threshold: 110000 }    // R18 S6 line 7, S16 (C), S25 (joint)
          },
          single: {
            // R16 sec 2.2 (S1 p.40, S9): single and separate schedule, published bases
            schedule: [
              { over: 0, base: 0, rate: 0.04 },
              { over: 8500, base: 340, rate: 0.045 },
              { over: 11700, base: 484, rate: 0.0525 },
              { over: 13900, base: 600, rate: 0.055 },
              { over: 80650, base: 4271, rate: 0.06 },
              { over: 215400, base: 12356, rate: 0.0685 },
              { over: 1077550, base: 71413, rate: 0.0965 },
              { over: 5000000, base: 449929, rate: 0.103 },
              { over: 25000000, base: 2509929, rate: 0.109 }
            ],
            tableUsesPublishedBases: true,               // R16 S3: all 1,302 rows reproduced with the published bases
            // R16 sec 2.3 (S1 pp.43-44, S12 (d-4)): worksheets 7 to 11
            wsFirstNumber: 7,
            ws1: { flatRate: 0.06, start: 107650, stop: 157650, tiMax: 215400 },
            wsHigh: [
              { tiOver: 215400, agiOver: 215400, rb: 568, ib: 1831 },
              { tiOver: 1077550, agiOver: 1077550, rb: 2399, ib: 30172 },
              { tiOver: 5000000, agiOver: 5000000, rb: 32571, ib: 32500 }
            ],
            stdDeduction: 8000,                          // R16 sec 3 (S1 p.19)
            // R16 sec 4 (S1 p.20 table 1, S16 606(b)(2)(A)): flat amounts, no household size; over $28,000 no credit
            householdCredit: [
              { upTo: 5000, vals: [75, 75, 75, 75, 75, 75, 75], extra: 0 },
              { upTo: 6000, vals: [60, 60, 60, 60, 60, 60, 60], extra: 0 },
              { upTo: 7000, vals: [50, 50, 50, 50, 50, 50, 50], extra: 0 },
              { upTo: 20000, vals: [45, 45, 45, 45, 45, 45, 45], extra: 0 },
              { upTo: 25000, vals: [40, 40, 40, 40, 40, 40, 40], extra: 0 },
              { upTo: 28000, vals: [20, 20, 20, 20, 20, 20, 20], extra: 0 }
            ],
            householdSizePlus: 1, householdCreditUsesBothSpouses: false,
            itemized: { peaseThreshold: 340700, ws3Threshold: 100000 },    // R16 sec 3 (S4 pp.18-20)
            it216Allowed: true, it216Line7: 'own',        // R16 sec 5 (S6): line 7 = own earned income again
            escc: { threshold: 75000 }     // R18 S6 line 7, S16 (C), S25 (single)
          },
          hoh: {
            // R16 sec 2.2 (S1 p.40, S9 601(b)): head of household schedule, published bases
            schedule: [
              { over: 0, base: 0, rate: 0.04 },
              { over: 12800, base: 512, rate: 0.045 },
              { over: 17650, base: 730, rate: 0.0525 },
              { over: 20900, base: 901, rate: 0.055 },
              { over: 107650, base: 5672, rate: 0.06 },
              { over: 269300, base: 15371, rate: 0.0685 },
              { over: 1616450, base: 107651, rate: 0.0965 },
              { over: 5000000, base: 434163, rate: 0.103 },
              { over: 25000000, base: 2494163, rate: 0.109 }
            ],
            tableUsesPublishedBases: true,               // R16 S3
            // R16 sec 2.3 (S1 pp.45-46, S12 (d-4)): worksheets 12 to 16
            wsFirstNumber: 12,
            ws1: { flatRate: 0.06, start: 107650, stop: 157650, tiMax: 269300 },
            wsHigh: [
              { tiOver: 269300, agiOver: 269300, rb: 787, ib: 2289 },
              { tiOver: 1616450, agiOver: 1616450, rb: 3076, ib: 45261 },
              { tiOver: 5000000, agiOver: 5000000, rb: 48337, ib: 32500 }
            ],
            stdDeduction: 11200,                         // R16 sec 3 (S1 p.19)
            householdCredit: null,                       // R16 sec 4: table 2, the joint table (set below PARAMS)
            householdSizePlus: 1, householdCreditUsesBothSpouses: false,   // R16 sec 4: dependents + 1
            itemized: { peaseThreshold: 374800, ws3Threshold: 150000 },    // R16 sec 3 (S4 pp.18-20)
            it216Allowed: true, it216Line7: 'own',        // R16 sec 5 (S6)
            escc: { threshold: 75000 }     // R18 S6 line 7, S16 (C), S25 (hoh)
          },
          separate: {
            schedule: null,                              // R16 sec 2.2: the single schedule (set below PARAMS)
            tableUsesPublishedBases: true,               // R16 S3: single and separate share one column
            wsFirstNumber: 7,                            // R16 sec 2.3: single and separate share worksheets 7 to 11
            ws1: null, wsHigh: null,                     // set below PARAMS from single
            stdDeduction: 8000,                          // R16 sec 3 (S1 p.19)
            // R16 sec 4 (S1 p.20 table 3, notes 3 and 4; S16 606(b)): printed table, combined federal AGI of
            // both spouses, household size = dependents on both returns + 2; over $32,000 no credit
            householdCredit: [
              { upTo: 5000, vals: [45, 53, 60, 68, 75, 83, 90], extra: 8 },
              { upTo: 6000, vals: [38, 45, 53, 60, 68, 75, 83], extra: 8 },
              { upTo: 7000, vals: [33, 40, 48, 55, 63, 70, 78], extra: 8 },
              { upTo: 20000, vals: [30, 38, 45, 53, 60, 68, 75], extra: 8 },
              { upTo: 22000, vals: [30, 35, 40, 45, 50, 55, 60], extra: 5 },
              { upTo: 25000, vals: [25, 30, 35, 40, 45, 50, 55], extra: 5 },
              { upTo: 28000, vals: [20, 23, 25, 28, 30, 33, 35], extra: 3 },
              { upTo: 32000, vals: [10, 13, 15, 18, 20, 23, 25], extra: 3 }
            ],
            householdSizePlus: 2, householdCreditUsesBothSpouses: true,
            itemized: { peaseThreshold: 204400, ws3Threshold: 100000 },    // R16 sec 3 (S4 pp.18-20)
            it216Allowed: false, it216Line7: 'own',       // R16 sec 5 (S6): not "considered unmarried"
            escc: { threshold: 55000 }     // R18 S6 line 7, S16 (C), S25 (separate)
          }
        }
      },
      nj: {
        tableLimit: 100000, tableBand: 50,               // R04 sec 2; R15 sec 2: every status
        personalExemption: 1000, dependentExemption: 1500, collegeExemption: 1000, collegeAgeLimit: 22, // R04 sec 3; R15 sec 4
        // R04 sec 6: NJ CTC 2025, children age 5 or younger, line 42 <= 80,000 (R15 sec 7: every status)
        ctcMaxAge: 5,
        ctcTiers: [ { upTo: 30000, amt: 1000 }, { upTo: 40000, amt: 800 }, { upTo: 50000, amt: 600 },
                    { upTo: 60000, amt: 400 }, { upTo: 80000, amt: 200 } ],
        eitcRate: 0.40,                                  // R04 sec 6; R09 sec 6; spec "New Jersey resident rules"
        // R04 sec 6 / R08 1d Worksheet J tiers on line 42
        careTiers: [ { upTo: 30000, pct: 0.50 }, { upTo: 60000, pct: 0.40 }, { upTo: 90000, pct: 0.30 },
                     { upTo: 120000, pct: 0.20 }, { upTo: 150000, pct: 0.10 } ],
        cojDecimals: 7,                                  // R04 7a line 3
        nrIncomePctDecimals: 4,                          // R20 S1, S2 line 41 ('Carry your result to four decimal places'; example .6667)
        // Filing-status amounts and rule flags (draft spec sections 9, 14.3), identical 2025/2026 (R15 answer 9,
        // S2 diff). The Tax Table below $100,000 is the bracket sum at the row midpoint (njTax); for Table A that
        // equals the printed schedule, so it needs no 70,000-80,000 correction (R15 C1, all 2,000 rows "1 or 3").
        byStatus: {
          joint: {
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
            // R13 S1 (N.J.S.A. 54A:2-4 b(5), MFJ "$20,000 or less"), S2, S3: line 29 at or below this means line 43 = 0 (spec "New Jersey resident rules")
            noTaxGrossThreshold: 20000,   // R04 sec 4, 7a
            filingThreshold: 20000,       // R04 sec 4 / R09 sec 9: property tax benefit needs line 29 more than this
            spouseExemption: true,        // R04 sec 3: $1,000 for the spouse
            propertyTaxFraction: 1, propertyTaxMax: 15000, propertyTaxCredit: 50, propertyBenefitMin: 50,   // R04 sec 4, 7a
            ctcAllowed: true              // R04 sec 6
          },
          single: {
            // R15 S1 p.63, S13 54A:2-1 b.: Table A
            schedule: [
              { over: 0, rate: 0.014, sub: 0 },
              { over: 20000, rate: 0.0175, sub: 70.00 },
              { over: 35000, rate: 0.035, sub: 682.50 },
              { over: 40000, rate: 0.05525, sub: 1492.50 },
              { over: 75000, rate: 0.0637, sub: 2126.25 },
              { over: 500000, rate: 0.0897, sub: 15126.25 },
              { over: 1000000, rate: 0.1075, sub: 32926.25 }
            ],
            noTaxGrossThreshold: 10000,   // R15 S13 54A:2-4 a., S7, sec 3
            filingThreshold: 10000,       // R15 S1 p.25, S8, sec 5
            spouseExemption: false,       // R15 S1 line 6, S16, sec 4
            propertyTaxFraction: 1, propertyTaxMax: 15000, propertyTaxCredit: 50, propertyBenefitMin: 50,   // R15 S1 pp.28-29, 34, sec 5
            ctcAllowed: true              // R15 S9, S11, sec 7
          },
          hoh: {
            schedule: null,               // R15 S1 p.63, S13 54A:2-1 a.: Table B, the joint schedule (set below PARAMS)
            noTaxGrossThreshold: 20000,   // R15 S13 54A:2-4, S7, sec 3
            filingThreshold: 20000,       // R15 S1 p.25, S8, sec 5
            spouseExemption: false,       // R15 S1 line 6, sec 4
            propertyTaxFraction: 1, propertyTaxMax: 15000, propertyTaxCredit: 50, propertyBenefitMin: 50,   // R15 sec 5
            ctcAllowed: true              // R15 sec 7
          },
          separate: {
            schedule: null,               // R15 S1 p.63, S13 54A:2-1 b.: Table A (set below PARAMS)
            noTaxGrossThreshold: 10000,   // R15 S13 54A:2-4 c., S7, sec 3
            filingThreshold: 10000,       // R15 S1 p.25, S8, sec 5
            spouseExemption: false,       // R15 S1 line 6, S16, sec 4
            // R15 S1 pp.26, 28, 29, 34, S15 54A:3A-20 b., sec 5 (spouses who maintained the same main home):
            // line 40a is one-half of the property tax, deduction cap $7,500, credit and compare amount $25
            propertyTaxFraction: 0.5, propertyTaxMax: 7500, propertyTaxCredit: 25, propertyBenefitMin: 25,
            ctcAllowed: false             // R15 S1 line 65, S9, S11, sec 7
          }
        }
      },
      // New York City resident tax and credits (NY residents draft sections 8D, 14.5; research/19 = R19).
      nyc: {
        // R19 S1 line 47a, S2: Tax Table below 65,000 of line 47; bands [0,18), [18,25), [25,50), [50,100), then $50
        // wide; cell = round(schedule at the band midpoint, published bases) (R19 S2 reproduction check, 0 mismatches)
        tableLimit: 65000, tableFirstBands: [0, 18, 25, 50, 100], tableBand: 50,
        // R19 S1 line 69, A2b: fixed school tax credit when federal AGI ("income") is at most 250,000
        schoolFixedAgiMax: 250000,
        // R19 S1 line 69a, A2c: 0.171% to T1, then base + 0.228% of the excess; only when line 47 is at most 500,000
        schoolRateLow: 0.00171, schoolRateHigh: 0.00228, schoolRateMaxTi: 500000,
        // R26 item A, IT-201-I 2025 line 69a: no rate reduction when "income" (federal AGI) is more than 500,000
        schoolRateAgiMax: 500000,
        // R19 S3 NYC EIC rate table and rate worksheet, A2d: "Equal to or over / But under"; ramp rows subtract
        // round4((line 33 - rampFrom) x 0.00002)
        eicRampRate: 0.00002,
        eicRates: [
          { under: 5000, rate: 0.30, rampFrom: null }, { under: 7500, rate: 0.30, rampFrom: 4999 },
          { under: 15000, rate: 0.25, rampFrom: null }, { under: 17500, rate: 0.25, rampFrom: 14999 },
          { under: 20000, rate: 0.20, rampFrom: null }, { under: 22500, rate: 0.20, rampFrom: 19999 },
          { under: 40000, rate: 0.15, rampFrom: null }, { under: 42500, rate: 0.15, rampFrom: 39999 },
          { under: Infinity, rate: 0.10, rampFrom: null }
        ],
        // R19 S4 Worksheet 2 and the page 7 limitation table ("Over / But not over"; the first row covers any amount up
        // to 25,000 including zero or negative), A2e: child under 4 on December 31
        careChildAgeLimit: 4,
        careTable: [
          [25000, 0.750], [25200, 0.735], [25400, 0.705], [25600, 0.675], [25800, 0.645], [26000, 0.615], [26200, 0.585],
          [26400, 0.555], [26600, 0.525], [26800, 0.495], [27000, 0.465], [27200, 0.435], [27400, 0.405], [27600, 0.375],
          [27800, 0.345], [28000, 0.315], [28200, 0.285], [28400, 0.255], [28600, 0.225], [28800, 0.195], [29000, 0.165],
          [29200, 0.135], [29400, 0.105], [29600, 0.075], [29800, 0.045], [30000, 0.015], [Infinity, 0]
        ],
        // R19 S5 lines A to E and 1 to 11, S8 (B): investment income limit, phase-out width
        elimInvestmentLimit: 10000, elimWidth: 5000,
        provisional: false,
        byStatus: {
          joint: {
            // R19 S1 p.40 NYC rate schedule (MFJ), published whole-dollar bases
            schedule: [
              { over: 0, base: 0, rate: 0.03078 }, { over: 21600, base: 665, rate: 0.03762 },
              { over: 45000, base: 1545, rate: 0.03819 }, { over: 90000, base: 3264, rate: 0.03876 }
            ],
            // R19 S1 table 5, A2a: per person in the household ("over / not over"); over 22,500 no credit
            householdCredit: [
              { upTo: 15000, vals: [30, 60, 90, 120, 150, 180, 210], extra: 30 },
              { upTo: 17500, vals: [25, 50, 75, 100, 125, 150, 175], extra: 25 },
              { upTo: 20000, vals: [15, 30, 45, 60, 75, 90, 105], extra: 15 },
              { upTo: 22500, vals: [10, 20, 30, 40, 50, 60, 70], extra: 10 }
            ],
            schoolFixed: 125,                              // R19 S1 line 69, A2b
            schoolRateT1: 21600, schoolRateBase: 37,       // R19 S1 line 69a, A2c
            // R19 S5 line 2, S8 (B): thresholds by number of dependents (last entry: 7 or more)
            elimThresholds: [36789, 46350, 54545, 61071, 68403, 75204, 91902]
          },
          single: {
            // R19 S1 p.40 NYC rate schedule (single and married filing separately), published bases
            schedule: [
              { over: 0, base: 0, rate: 0.03078 }, { over: 12000, base: 369, rate: 0.03762 },
              { over: 25000, base: 858, rate: 0.03819 }, { over: 50000, base: 1813, rate: 0.03876 }
            ],
            // R19 S1 table 4, A2a: flat amounts; over 12,500 no credit
            householdCredit: [
              { upTo: 10000, vals: [15, 15, 15, 15, 15, 15, 15], extra: 0 },
              { upTo: 12500, vals: [10, 10, 10, 10, 10, 10, 10], extra: 0 }
            ],
            schoolFixed: 63,                               // R19 S1 line 69, A2b
            schoolRateT1: 12000, schoolRateBase: 21,       // R19 S1 line 69a, A2c
            // R19 S5 line 2, S8 (B): single, head of household, separate (last entry: 8 or more)
            elimThresholds: [31503, 36824, 46512, 53711, 59928, 65712, 74565, 88361]
          },
          hoh: {
            // R19 S1 p.40 NYC rate schedule (head of household), published bases
            schedule: [
              { over: 0, base: 0, rate: 0.03078 }, { over: 14400, base: 443, rate: 0.03762 },
              { over: 30000, base: 1030, rate: 0.03819 }, { over: 60000, base: 2176, rate: 0.03876 }
            ],
            householdCredit: null,                         // R19 S1, A2a: table 5, the joint table (set below PARAMS)
            schoolFixed: 63,                               // R19 S1 line 69, A2b
            schoolRateT1: 14400, schoolRateBase: 25,       // R19 S1 line 69a, A2c
            elimThresholds: null                           // R19 S5 line 2: the single column (set below PARAMS)
          },
          separate: {
            schedule: null,                                // R19 S1 p.40: the single schedule (set below PARAMS)
            // R19 S1 table 6, A2a (note 5 "The credit amounts have been rounded"; printed values): combined federal AGI
            // of both spouses, household size = dependents on both returns + 2
            householdCredit: [
              { upTo: 15000, vals: [15, 30, 45, 60, 75, 90, 105], extra: 15 },
              { upTo: 17500, vals: [13, 25, 38, 50, 63, 75, 88], extra: 13 },
              { upTo: 20000, vals: [8, 15, 23, 30, 38, 45, 53], extra: 8 },
              { upTo: 22500, vals: [5, 10, 15, 20, 25, 30, 35], extra: 5 }
            ],
            schoolFixed: 63,                               // R19 S1 line 69, A2b
            schoolRateT1: 12000, schoolRateBase: 21,       // R19 S1 line 69a, A2c ("as Single")
            elimThresholds: null                           // R19 S5 line 2: the single column (set below PARAMS)
          }
        }
      },
      // Yonkers resident surcharge and nonresident earnings tax (NY residents draft sections 8E, 14.4).
      yonkers: {
        surchargeRate: 0.1675,                             // R19 S1 line 55 worksheet line n, S20
        earningsRate: 0.005,                               // R19 S23 line 6, S20, S22; R16 S7
        // R19 S23 exclusion table, 12 months ("over $0 but not over $10,000 ... over $30,000 no exclusion"), S22
        exclusion: [ { upTo: 10000, amt: 3000 }, { upTo: 20000, amt: 2000 }, { upTo: 30000, amt: 1000 } ],
        provisional: false
      },
      // R08 Part 2 items 7a, 8e (validation warnings only)
      limits: { k401: 23500, dcfsa: 5000 },
      // R12 sec 1a / Table A: RP24-25 sec 2.01(1) self-only $4,300, family $8,550; IRC 223(b)(3)(B) catch-up $1,000
      hsa: { selfOnly: 4300, family: 8550, catchUp: 1000 },
      // spec "Year parameters": health FSA salary reduction limit per employee, RP24-40 sec 3.16
      healthFsaLimit: 3300,
      // Withholding helper (W-4 helper draft section 10).
      withholding: {
        // R29 1c, 6: Pub 15-T Table 3 "Monthly Semimonthly Biweekly Weekly ... 12 24 26 52" (W3 page 10); N7 page 25 agrees
        periodsPerYear: { weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12 },
        // R32 CHECK 6 (draft C4): a 365 or 366 day year holds at most 53 weekly and 27 biweekly paydays
        maxChecksLeft: { weekly: 53, biweekly: 27, semimonthly: 24, monthly: 12 },
        safeHarbourProvisional: false,                     // R32 sec 1: the 2025 penalty forms are published (P1, P11, P6)
        fedSafeHarbourPercent: 90,                         // R32 P1: Form 2210 (2025) line 5 "Multiply line 4 by 90% (0.90)"; R29 3a W9 page 1
        fedNoPenaltyBelow: 1000,                           // R32 P1: Form 2210 (2025) lines 4 and 7 "If less than $1,000, stop"
        fedLastDueDate: '2026-01-15',                      // R32 CHECK 3, P13: Form 1040-ES (2025) page 3 "4th payment ... Jan. 15, 2026"
        nySafeHarbourPercent: 90,                          // R32 P11: IT-2105.9 (2025) line 13 "Multiply line 12 by 90% (.90)"; R29 N12
        nyNoPenaltyBelowPerTax: 300,                       // R32 P11, P12: IT-2105.9 line 15 "less than $300", IT-2105.9-I "Multiply line e by $300"; R31 1.1
        nyLastDueDate: '2026-01-15',                       // R32 CHECK 3, P15: IT-2105 (2025) "Calendar-year filer due dates: ... January 15, 2026"
        njSafeHarbourPercent: 80,                          // R32 P6: NJ-2210 (2025) line 4a ".80 (80%)"; R29 J5
        njNoPenaltyBelow: 400,                             // R32 P6, P8: NJ-2210 and NJ-2210NR (2025) line 3 "If less than $400"
        njLastDueDate: '2026-01-15'                        // R32 CHECK 3, P6: NJ-2210 (2025) "(D) Jan 15, 2026"
      }
    },

    2026: {
      fed: {
        tableLimit: 100000,          // R01 sec 1; R14 S7, S8, Table 2: same for every status
        ctcPerChild: 2200, ctcAgeLimit: 17, odcPerDependent: 500,           // R01 sec 3 (RP25-32 4.05; S8812-26); R14 Table 6
        ctcPhaseoutStep: 1000, ctcPhaseoutRate: 0.05,
        actcMaxPerChild: 1700, actcEarnedFloor: 2500, actcEarnedRate: 0.15, actcPartIIBThreshold: 5100,
        saltPhaseRate: 0.30,         // R01 sec 4; R08 Part 2 item 2; R14 Table 5
        // R05 F1 (60%), F3 (0.5% floor); R14 Table 5: own AGI for every status
        charityPctLimit: 0.60, charityFloorRate: 0.005,
        // R01 sec 5 / R05 F4: IRS worksheet 5.4% (SPEC fidelity rule 5); R14 S3, S10, Table 5: 5.4% for every
        // status. The start is by status (byStatus.itemizedLimitation).
        itemizedLimitation: { rate: 0.054 },
        // R08 1a: 2026 statute and IRS draft table: 50% minus 1 pt per $2,000 over 15,000 (floor 35%); the
        // second step is by status (byStatus.care; R14 S3 sec 70405, S13 draft, Table 7)
        care: { expenseCap1: 3000, expenseCap2: 6000, childAgeLimit: 13,
                basePoints: 50, s1Start: 15000, s1Width: 2000, s1MaxPoints: 15 },
        dcfsaLimit: 7500,            // R09 sec 10 line 21 (I2441-26D: "Enter $7,500"): plan clamp, every status (R14 Table 7)
        scholarshipCreditMax: null,  // spec 24.1; R11 sec 1: starts with 2027
        // R09 sec 1a (RP25-32 sec .06; IRC 32(b)(1) statutory percentages); R14 Table 8: same for every status
        eic: { creditPct: [0.0765, 0.34, 0.40, 0.45], phaseoutPct: [0.0765, 0.1598, 0.2106, 0.2106],
               maxCredit: [664, 4427, 7316, 8231], earnedAmount: [8680, 13020, 18290, 18290],
               investmentLimit: 12200, band: 50 },
        amt: { phaseoutRate: 0.50 },  // R07 sec 4 (RP25-32 sec 4.10); R14 S3 sec 70107, S28, Table 9: every status
        // R25 evidence 1 (IRC 56(b)(1)(E) "Section 68 shall not apply"), rule items 3-5: Form 6251 line 3 = -R
        // for itemizers, every status. Provisional: the draft 2026 Form 6251 has no line for it (R25 evidence 4).
        amtRemovesItemizedLimitation: true,
        niitRate: 0.038,              // R07 sec 3
        addlMedicareRate: 0.009, addlMedicareWithholdThreshold: 200000, // R02 sec 2; R14 Table 10
        byStatus: {
          joint: {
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
            stdDeduction: 32200,         // R01 sec 2 (RP25-32 sec 4.14)
            ctcPhaseoutThreshold: 400000, // R01 sec 3
            saltCap: 40400, saltThreshold: 505000, saltFloor: 10000, saltHalveAfterWorksheet: false, // R01 sec 4; R08 Part 2 item 2
            nonItemizerCharityMax: 2000, // R05 F2 (170(p) $2,000 MFJ)
            itemizedLimitation: { threshold: 768700 },   // R01 sec 5 / R05 F4: over $768,700
            care: { s2Start: 150000, s2Width: 4000, s2MaxPoints: 15 },   // R08 1a: minus 1 pt per $4,000 (joint) over 150,000, floor 20%
            careCreditAllowed: true, form2441Line5: 'spouse', form2441Line19: 'spouse',
            dcfsaExclusion: 7500,        // R09 sec 10 line 21 (I2441-26D: "Enter $7,500")
            eicAllowed: true,
            eic: { phaseoutStart: [18140, 31160, 31160, 31160], phaseoutEnd: [26820, 58863, 65899, 70244] }, // R09 sec 1a (RP25-32 sec .06)
            // R07 sec 4 (RP25-32 sec 4.10; F6251-26D; I6251-26D)
            amt: { exemption: 140200, phaseoutStart: 1000000, breakpoint: 244500, sub28: 4890, addBackZeroPoint: null },
            qdcgt: { zeroMax: 98900, fifteenMax: 613700 },     // R07 sec 1 (RP25-32 sec 4.03)
            niitThreshold: 250000,           // R07 sec 3
            addlMedicareThreshold: 250000    // R02 sec 2
          },
          single: {
            // R14 S2 sec 4.01 Table 3, Table 1
            brackets: [
              { over: 0, base: 0, rate: 0.10 },
              { over: 12400, base: 1240, rate: 0.12 },
              { over: 50400, base: 5800, rate: 0.22 },
              { over: 105700, base: 17966, rate: 0.24 },
              { over: 201775, base: 41024, rate: 0.32 },
              { over: 256225, base: 58448, rate: 0.35 },
              { over: 640600, base: 192979.25, rate: 0.37 }
            ],
            // R14 S8 Tax Computation Worksheet section A, Table 2
            tcw: [
              { upTo: 105700, rate: 0.22, sub: 5288.00 },
              { upTo: 201775, rate: 0.24, sub: 7402.00 },
              { upTo: 256225, rate: 0.32, sub: 23544.00 },
              { upTo: 640600, rate: 0.35, sub: 31230.75 },
              { upTo: Infinity, rate: 0.37, sub: 44042.75 }
            ],
            stdDeduction: 16100,             // R14 S2 sec 4.14, Table 3
            ctcPhaseoutThreshold: 200000,    // R14 S11, S26, Table 6
            saltCap: 40400, saltThreshold: 505000, saltFloor: 10000, saltHalveAfterWorksheet: false, // R14 S10 (draft), S30, Table 5
            nonItemizerCharityMax: 1000,     // R14 S3 sec 70424, S30 170(p), Table 5
            itemizedLimitation: { threshold: 640600 },   // R14 S10 (draft), S3, Table 5
            care: { s2Start: 75000, s2Width: 2000, s2MaxPoints: 15 },   // R14 S3 sec 70405, S13 (draft), Table 7: non-joint column
            careCreditAllowed: true, form2441Line5: 'own', form2441Line19: 'own',
            dcfsaExclusion: 7500,            // R14 S13, Table 7
            eicAllowed: true,
            eic: { phaseoutStart: [10860, 23890, 23890, 23890], phaseoutEnd: [19540, 51593, 58629, 62974] }, // R14 S2 4.06, Table 8
            amt: { exemption: 90100, phaseoutStart: 500000, breakpoint: 244500, sub28: 4890, addBackZeroPoint: null }, // R14 S2 4.10, S15, Table 9
            qdcgt: { zeroMax: 49450, fifteenMax: 545500 },   // R14 S2 4.03, Table 4
            niitThreshold: 200000,           // R14 S17, Table 10
            addlMedicareThreshold: 200000    // R14 S16, Table 10
          },
          hoh: {
            // R14 S2 sec 4.01 Table 2, Table 1
            brackets: [
              { over: 0, base: 0, rate: 0.10 },
              { over: 17700, base: 1770, rate: 0.12 },
              { over: 67450, base: 7740, rate: 0.22 },
              { over: 105700, base: 16155, rate: 0.24 },
              { over: 201750, base: 39207, rate: 0.32 },
              { over: 256200, base: 56631, rate: 0.35 },
              { over: 640600, base: 191171, rate: 0.37 }
            ],
            // R14 S8 Tax Computation Worksheet section D, Table 2
            tcw: [
              { upTo: 105700, rate: 0.22, sub: 7099.00 },
              { upTo: 201750, rate: 0.24, sub: 9213.00 },
              { upTo: 256200, rate: 0.32, sub: 25353.00 },
              { upTo: 640600, rate: 0.35, sub: 33039.00 },
              { upTo: Infinity, rate: 0.37, sub: 45851.00 }
            ],
            stdDeduction: 24150,             // R14 S2 sec 4.14, Table 3
            ctcPhaseoutThreshold: 200000,    // R14 S11, Table 6
            saltCap: 40400, saltThreshold: 505000, saltFloor: 10000, saltHalveAfterWorksheet: false, // R14 S10, Table 5
            nonItemizerCharityMax: 1000,     // R14 S3 sec 70424, Table 5
            itemizedLimitation: { threshold: 640600 },   // R14 S10, Table 5
            care: { s2Start: 75000, s2Width: 2000, s2MaxPoints: 15 },   // R14 S13, Table 7
            careCreditAllowed: true, form2441Line5: 'own', form2441Line19: 'own',
            dcfsaExclusion: 7500,            // R14 S13, Table 7
            eicAllowed: true,
            eic: { phaseoutStart: [10860, 23890, 23890, 23890], phaseoutEnd: [19540, 51593, 58629, 62974] }, // R14 Table 8
            amt: { exemption: 90100, phaseoutStart: 500000, breakpoint: 244500, sub28: 4890, addBackZeroPoint: null }, // R14 S15, Table 9
            qdcgt: { zeroMax: 66200, fifteenMax: 579600 },   // R14 S2 4.03, Table 4
            niitThreshold: 200000,
            addlMedicareThreshold: 200000
          },
          separate: {
            // R14 S2 sec 4.01 Table 4, Table 1
            brackets: [
              { over: 0, base: 0, rate: 0.10 },
              { over: 12400, base: 1240, rate: 0.12 },
              { over: 50400, base: 5800, rate: 0.22 },
              { over: 105700, base: 17966, rate: 0.24 },
              { over: 201775, base: 41024, rate: 0.32 },
              { over: 256225, base: 58448, rate: 0.35 },
              { over: 384350, base: 103291.75, rate: 0.37 }
            ],
            // R14 S8 Tax Computation Worksheet section C, Table 2
            tcw: [
              { upTo: 105700, rate: 0.22, sub: 5288.00 },
              { upTo: 201775, rate: 0.24, sub: 7402.00 },
              { upTo: 256225, rate: 0.32, sub: 23544.00 },
              { upTo: 384350, rate: 0.35, sub: 31230.75 },
              { upTo: Infinity, rate: 0.37, sub: 38917.75 }
            ],
            stdDeduction: 16100,             // R14 S2 sec 4.14, Table 3
            ctcPhaseoutThreshold: 200000,    // R14 S11, Table 6
            saltCap: 40400, saltThreshold: 252500, saltFloor: 10000, saltHalveAfterWorksheet: true, // R14 S10 (draft), S30, Table 5
            nonItemizerCharityMax: 1000,     // R14 S3 sec 70424, Table 5
            itemizedLimitation: { threshold: 384350 },   // R14 S10 (draft), S3, Table 5
            care: { s2Start: 75000, s2Width: 2000, s2MaxPoints: 15 },   // unused (careCreditAllowed false)
            careCreditAllowed: false, form2441Line5: 'own', form2441Line19: 'otherSpouse',   // R14 S13, S25, Table 7
            dcfsaExclusion: 3750,            // R14 S13, S25 129, Table 7
            eicAllowed: false,               // R14 S27 32(d), Table 8
            eic: { phaseoutStart: [10860, 23890, 23890, 23890], phaseoutEnd: [19540, 51593, 58629, 62974] }, // unused
            // R14 S15 (draft) line 4, S28, Table 9: zero point 640,200 (500,000 + 70,100 / 0.5)
            amt: { exemption: 70100, phaseoutStart: 500000, breakpoint: 122250, sub28: 2445, addBackZeroPoint: 640200 },
            qdcgt: { zeroMax: 49450, fifteenMax: 306850 },   // R14 S2 4.03, Table 4
            niitThreshold: 125000,           // R14 S17, Table 10
            addlMedicareThreshold: 125000    // R14 S16, Table 10
          }
        }
      },
      payroll: {
        ssRate: 0.062, ssBase: 184500, medicareRate: 0.0145,            // R02 sec 1, 2
        // R33 A1: E23 (IW2-26) "should not exceed $11,439 ($184,500 x 6.2%)", E13 (P15-26) wage base $184,500,
        // E21 (F8919-26) line 7, E8 (I1040-26D, draft) "in excess of $11,439.00"; spec section 17.4
        ssMaxTax: 11439.00,
        nyDblRate: 0.005, nyDblAnnualMax: 31.20, nyPflRate: 0.00432, nyPflMax: 411.91, // R02 sec 4
        njUiRate: 0.003825, njWfRate: 0.000425, njUiBase: 44800,        // R02 sec 3
        njTdiRate: 0.0019, njFliRate: 0.0023, njTdiFliBase: 171100
      },
      ny: {
        tableTiLimit: 65000, worksheetAgi: 107650,   // R03 2.1 (assumed to carry over, R03 UNVERIFIED 1); R16 sec 2.1
        phaseInWidth: 50000, ws6Agi: 25000000, ws6Rate: 0.109,   // R16 sec 2.3 (S8)
        dependentExemption: 1000,                        // R03 sec 4 (statute 616 unchanged); R16 sec 3
        eicRate: 0.30,                                   // R03 sec 6; 2026 not re-verified (R03 UNVERIFIED 4); R16 sec 5 (S16 606(d)(1))
        // R08 1c: no NY credit for nonresidents in 2026 (R16 sec 5). standalone true: the resident-only 606(c-2) credit
        // (R18 S17 (c-2): caps (D)(iii), percentage (E) "twenty-five hundred thousandths of a percentage point for each
        // dollar", floor 4%, high-income reduction (3); NY residents draft section 8B.4). Provisional (no 2026 form).
        care: { standalone: true, caps: [3000, 6000, 7500, 8500, 9000], childAgeLimit: 13,
                maxPct: 0.55, startAgi: 15000, phasePerDollar: 0.0000025, floorPct: 0.04,
                highStart: 750000, highPerThousand: 20, highStep: 1000 },
        // R05 ambiguity 6: use 2025 NY itemized mechanics, provisional (R03 UNVERIFIED 3)
        itemized: { peaseRate: 0.03, peaseMaxShare: 0.80 },
        // R08 Part 2 item 3b / spec "Options": NY gifts follow the federal 0.5% floor only when the
        // option is explicitly true (2026 only); by default IT-196 line 16 is the cash gift with no floor (R05 NY)
        giftsFollowFederalFloorOption: true,
        provisional: true,
        // R18 S6, S16 (B) (500 for 2026 and after), S20, S25 (Department page, updated March 10, 2026; not provisional)
        escc: { youngChild: 1000, youngMaxAge: 3, olderChild: 500, olderMaxAge: 16, rate: 0.0165, agiStep: 1000 },
        it112rDecimals: 4,                               // R18 S13 line 26 (2025 form; no 2026 form, provisional)
        byStatus: {
          joint: {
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
            tableUsesPublishedBases: false,
            // R03 3.2: Tax Law 601(d-5)(1) constants mapped onto the 2025 worksheet layout (derived); R16 sec 2.3 (S8) confirms
            wsFirstNumber: 1,
            ws1: { flatRate: 0.054, start: 107650, stop: 157650, tiMax: 161550 },
            wsHigh: [
              { tiOver: 161550, agiOver: 161550, rb: 333, ib: 807 },
              { tiOver: 323200, agiOver: 323200, rb: 1140, ib: 3071 },
              { tiOver: 2155350, agiOver: 2155350, rb: 4211, ib: 60350 },
              { tiOver: 5000000, agiOver: 5000000, rb: 64561, ib: 32500 }
            ],
            stdDeduction: 16050,                         // R03 sec 4 (statute 614 unchanged)
            householdCredit: null,                       // filled below from 2025 (R03 UNVERIFIED 4)
            householdSizePlus: 2, householdCreditUsesBothSpouses: false,
            itemized: { peaseThreshold: 408850, ws3Threshold: 200000 },    // R05 ambiguity 6 (R03 UNVERIFIED 3)
            it216Allowed: true, it216Line7: 'spouse',     // 2026: allows the 606(c-2) credit (R18 S17 (c-2)(1)(A)); line 7 unused
            escc: { threshold: 110000 }    // R18 S16 (C), S25 (Department page, updated March 10, 2026): same as 2025 (joint)
          },
          single: {
            // R16 sec 2.2 (S8 p.10, S9 601(c)(1)(B)(vii)): 2026 single and separate schedule, published bases
            schedule: [
              { over: 0, base: 0, rate: 0.039 },
              { over: 8500, base: 332, rate: 0.044 },
              { over: 11700, base: 473, rate: 0.0515 },
              { over: 13900, base: 586, rate: 0.054 },
              { over: 80650, base: 4191, rate: 0.059 },
              { over: 215400, base: 12141, rate: 0.0685 },
              { over: 1077550, base: 71198, rate: 0.0965 },
              { over: 5000000, base: 449714, rate: 0.103 },
              { over: 25000000, base: 2509714, rate: 0.109 }
            ],
            // R16 S3, open question 1: 2026 table unpublished; the 2025 method for this column (draft [OPEN 8])
            tableUsesPublishedBases: true,
            // R16 sec 2.3 (S8 p.4, S12 (d-5)): flat 5.90% per the published worksheet (draft [OPEN 9])
            wsFirstNumber: 7,
            ws1: { flatRate: 0.059, start: 107650, stop: 157650, tiMax: 215400 },
            wsHigh: [
              { tiOver: 215400, agiOver: 215400, rb: 567, ib: 2047 },
              { tiOver: 1077550, agiOver: 1077550, rb: 2614, ib: 30172 },
              { tiOver: 5000000, agiOver: 5000000, rb: 32786, ib: 32500 }
            ],
            stdDeduction: 8000,                          // R16 sec 3 (S8 p.2)
            householdCredit: null,                       // R16 sec 4: statute unchanged, 2025 table 1 (set below PARAMS)
            householdSizePlus: 1, householdCreditUsesBothSpouses: false,
            itemized: { peaseThreshold: 340700, ws3Threshold: 100000 },    // R16 sec 3: 2026 not published (draft [OPEN 10])
            it216Allowed: true, it216Line7: 'own',        // 2026: allows the 606(c-2) credit (R18 S17 (c-2)(1)(A))
            escc: { threshold: 75000 }     // R18 S16 (C), S25 (Department page, updated March 10, 2026): same as 2025 (single)
          },
          hoh: {
            // R16 sec 2.2 (S8 p.10, S9 601(b)(vii)): 2026 head of household schedule, published bases
            schedule: [
              { over: 0, base: 0, rate: 0.039 },
              { over: 12800, base: 499, rate: 0.044 },
              { over: 17650, base: 712, rate: 0.0515 },
              { over: 20900, base: 879, rate: 0.054 },
              { over: 107650, base: 5564, rate: 0.059 },
              { over: 269300, base: 15101, rate: 0.0685 },
              { over: 1616450, base: 107381, rate: 0.0965 },
              { over: 5000000, base: 433894, rate: 0.103 },
              { over: 25000000, base: 2493894, rate: 0.109 }
            ],
            tableUsesPublishedBases: true,               // draft [OPEN 8]
            // R16 sec 2.3 (S8 p.6, S12 (d-5)(2)): worksheets 12 to 16 (draft [OPEN 9])
            wsFirstNumber: 12,
            ws1: { flatRate: 0.059, start: 107650, stop: 157650, tiMax: 269300 },
            wsHigh: [
              { tiOver: 269300, agiOver: 269300, rb: 787, ib: 2559 },
              { tiOver: 1616450, agiOver: 1616450, rb: 3346, ib: 45260 },
              { tiOver: 5000000, agiOver: 5000000, rb: 48606, ib: 32500 }
            ],
            stdDeduction: 11200,                         // R16 sec 3 (S8 p.2)
            householdCredit: null,                       // R16 sec 4: table 2, the joint table (set below PARAMS)
            householdSizePlus: 1, householdCreditUsesBothSpouses: false,
            itemized: { peaseThreshold: 374800, ws3Threshold: 150000 },    // draft [OPEN 10]
            it216Allowed: true, it216Line7: 'own',
            escc: { threshold: 75000 }     // R18 S16 (C), S25 (Department page, updated March 10, 2026): same as 2025 (hoh)
          },
          separate: {
            schedule: null, tableUsesPublishedBases: true, wsFirstNumber: 7, ws1: null, wsHigh: null,   // single (set below PARAMS)
            stdDeduction: 8000,                          // R16 sec 3 (S8 p.2)
            householdCredit: null,                       // R16 sec 4: statute unchanged, 2025 table 3 (set below PARAMS)
            householdSizePlus: 2, householdCreditUsesBothSpouses: true,
            itemized: { peaseThreshold: 204400, ws3Threshold: 100000 },    // draft [OPEN 10]
            it216Allowed: false, it216Line7: 'own',       // R18 S17 (c-2)(1)(A): separate filers living together not eligible
            escc: { threshold: 55000 }     // R18 S16 (C), S25 (Department page, updated March 10, 2026): same as 2025 (separate)
          }
        }
      },
      nj: {
        tableLimit: 100000, tableBand: 50,
        personalExemption: 1000, dependentExemption: 1500, collegeExemption: 1000, collegeAgeLimit: 22,
        byStatus: null,                                  // R15 answer 9, S2 diff: identical to 2025 (filled below)
        ctcMaxAge: 5,
        // R04 sec 6: 2026 NJ CTC amounts (I-2026 p.44)
        ctcTiers: [ { upTo: 30000, amt: 1250 }, { upTo: 40000, amt: 1000 }, { upTo: 50000, amt: 750 },
                    { upTo: 60000, amt: 500 }, { upTo: 80000, amt: 250 } ],
        eitcRate: 0.40,
        careTiers: null,                                 // R08 1d: identical both years (filled below)
        cojDecimals: 7,
        nrIncomePctDecimals: 4                           // R20 S2 line 41 (2026 NJ-1040NR instructions, published)
      },
      // 2026 New York City: rates by statute (R19 S10 Tax Law 1304 Table A "after two thousand sixteen", S11 1304-B);
      // table, household, school, EIC and care values assumed unchanged from 2025 (draft [OPEN 16]); all provisional.
      nyc: {
        tableLimit: 65000, tableFirstBands: [0, 18, 25, 50, 100], tableBand: 50,
        schoolFixedAgiMax: 250000, schoolRateLow: 0.00171, schoolRateHigh: 0.00228, schoolRateMaxTi: 500000,
        schoolRateAgiMax: 500000,                          // R26 item A, IT-201-I 2025 line 69a (2026 same, P)
        eicRampRate: 0.00002, eicRates: null,              // R19 S12 1310(f): same table (set below PARAMS)
        careChildAgeLimit: 4, careTable: null,             // R19 S9 "have not attained the age of four"; table set below
        elimInvestmentLimit: 10000, elimWidth: 5000,       // R19 S8 (B), S5
        provisional: true,
        byStatus: {
          // schedule, householdCredit, schoolFixed, schoolRate*: the 2025 values (set below PARAMS). Elimination
          // thresholds: R19 A2f, 2025 x 1.0265312 (BLS CPI-U, S29; S8 (B)(iii), (3)(A)), rounded half up (draft [OPEN 17])
          joint: { elimThresholds: [37765, 47580, 55992, 62691, 70218, 77199, 94340] },
          single: { elimThresholds: [32339, 37801, 47746, 55136, 61518, 67455, 76543, 90705] },
          hoh: { elimThresholds: null },
          separate: { elimThresholds: null }
        }
      },
      // R19 S21 NYS-50-T-Y (1/26): surcharge 16.75%, earnings tax "has not changed", same exclusion bands; S19 cap 19.25%
      // through 2027. Provisional (no 2026 IT-201-I or Y-203-I; draft [OPEN 19]).
      yonkers: {
        surchargeRate: 0.1675, earningsRate: 0.005,
        exclusion: [ { upTo: 10000, amt: 3000 }, { upTo: 20000, amt: 2000 }, { upTo: 30000, amt: 1000 } ],
        provisional: true
      },
      limits: { k401: 24500, dcfsa: 7500 },              // R08 Part 2 items 7a, 8e
      // R12 sec 1a / Table A: RP25-19 sec 2.01(1) self-only $4,400, family $8,750; IRC 223(b)(3)(B) catch-up $1,000
      hsa: { selfOnly: 4400, family: 8750, catchUp: 1000 },
      // spec "Year parameters": health FSA salary reduction limit per employee, RP25-32 sec 4.15
      healthFsaLimit: 3400,
      // Withholding helper (W-4 helper draft section 10).
      withholding: {
        // R29 1c, 6: Pub 15-T Table 3 "12 24 26 52" (W4 page 9 "the same lines"); unchanged from 2025
        periodsPerYear: { weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12 },
        // R32 CHECK 6 (draft C4): at most 53 weekly and 27 biweekly paydays in a year
        maxChecksLeft: { weekly: 53, biweekly: 27, semimonthly: 24, monthly: 12 },
        // R32 sec 1 (draft R9): 2026 Form 2210 only an early release draft (P3); 2026 IT-2105.9 and IT-2105.9-I not published
        safeHarbourProvisional: true,
        fedSafeHarbourPercent: 90,                         // R32 P3: draft Form 2210 (2026) line 5 the same; R29 3a W7 page 24 "90% of your total expected tax for 2026"
        fedNoPenaltyBelow: 1000,                           // R32 P3: draft Form 2210 (2026) lines 4 and 7 "$1,000"; R29 W7 page 21
        fedLastDueDate: '2027-01-15',                      // R32 CHECK 3, P14: Form 1040-ES (2026) page 5 "4th payment ... Jan. 15, 2027"
        nySafeHarbourPercent: 90,                          // R29 3b N13 "at least 90%"
        nyNoPenaltyBelowPerTax: 300,                       // R29 3b N13 "at least $300 of either New York State, New York City, or Yonkers tax"
        nyLastDueDate: '2027-01-15',                       // R32 CHECK 3, P16: IT-2105-I (2026) "... and January 15, 2027"
        njSafeHarbourPercent: 80,                          // R32 P7: NJ-2210 (2026) line 4a ".80 (80%)"
        njNoPenaltyBelow: 400,                             // R32 P7, P9: NJ-2210 and NJ-2210NR (2026) line 3 "If less than $400"
        njLastDueDate: '2027-01-15'                        // R32 CHECK 3, P7, P17: NJ-2210 (2026) "(D) Jan 15, 2027"; NJ-1040-ES (2026) "JANUARY 15, 2027"
      }
    },

    // 2027: used only by the next-year plan (spec 18.10, from R34 section 7 round 2; ids Y1 to Y60 are R34's).
    // "carried over" values are the 2026 ones and are listed in provisionalItems (spec 18.10.10).
    2027: {
      fed: {
        tableLimit: 100000,          // carried over (item 1)
        ctcPerChild: 2300, actcMaxPerChild: 1800,                           // R34 Y1 3.05
        ctcAgeLimit: 17, odcPerDependent: 500,                              // R34 Y44 24(c)(1), 24(h)(4)(A)
        ctcPhaseoutStep: 1000, ctcPhaseoutRate: 0.05,                       // R34 Y44 24(b)(1)
        actcEarnedFloor: 2500, actcEarnedRate: 0.15,                        // R34 Y44 24(d)(1)(B)(i), 24(h)(6)
        actcPartIIBThreshold: 5400,                                         // R34 9.2: 3 x 1,800
        saltPhaseRate: 0.30,                                                // R34 Y11 sec. 70120
        charityPctLimit: 0.60, charityFloorRate: 0.005,                     // R34 Y11 sec. 70425
        itemizedLimitation: { rate: 0.054 },                                // carried over (item 2)
        // R34 Y11 sec. 70405, Y45 21(b)(1)(A), 21(c)
        care: { expenseCap1: 3000, expenseCap2: 6000, childAgeLimit: 13,
                basePoints: 50, s1Start: 15000, s1Width: 2000, s1MaxPoints: 15 },
        dcfsaLimit: 7500,                                                   // R34 Y11 sec. 70404
        scholarshipCreditMax: 1700,                                         // R11 sec 1 IRC25F (b)(1); IRB2026-48 1.25F-2(c)(1)(ii)
        // R34 Y48 32(b)(1) (percentages); Y1 3.06 (amounts, investment limit); band carried over (item 3)
        eic: { creditPct: [0.0765, 0.34, 0.40, 0.45], phaseoutPct: [0.0765, 0.1598, 0.2106, 0.2106],
               maxCredit: [685, 4573, 7552, 8496], earnedAmount: [8960, 13450, 18880, 18880],
               investmentLimit: 12600, band: 50 },
        amt: { phaseoutRate: 0.50 },                                        // R34 Y11 sec. 70107(c)
        amtRemovesItemizedLimitation: true,                                 // R34 Y47 56(b)(1)(E)
        niitRate: 0.038,                                                    // R34 Y12, Y13
        addlMedicareRate: 0.009, addlMedicareWithholdThreshold: 200000,     // R34 Y14, Y49 3102(f)(1)
        // byStatus: R34 Y1 Tables 1 to 4, 3.03, 3.06, 3.11, 3.15; tcw and sub28 worked out from law (spec 18.10.2);
        // s2MaxPoints spec 18.10.8; saltHalveAfterWorksheet carried over (item 4)
        byStatus: {
          joint: {
            brackets: [
              { over: 0, base: 0, rate: 0.10 },
              { over: 25600, base: 2560, rate: 0.12 },
              { over: 104050, base: 11974, rate: 0.22 },
              { over: 218250, base: 37098, rate: 0.24 },
              { over: 416650, base: 84714, rate: 0.32 },
              { over: 529100, base: 120698, rate: 0.35 },
              { over: 793650, base: 213290.50, rate: 0.37 }
            ],
            tcw: [
              { upTo: 104050, rate: 0.12, sub: 512.00 },
              { upTo: 218250, rate: 0.22, sub: 10917.00 },
              { upTo: 416650, rate: 0.24, sub: 15282.00 },
              { upTo: 529100, rate: 0.32, sub: 48614.00 },
              { upTo: 793650, rate: 0.35, sub: 64487.00 },
              { upTo: Infinity, rate: 0.37, sub: 80360.00 }
            ],
            stdDeduction: 33200,
            ctcPhaseoutThreshold: 400000,
            saltCap: 40804, saltThreshold: 510050, saltFloor: 10000, saltHalveAfterWorksheet: false,
            nonItemizerCharityMax: 2000,
            itemizedLimitation: { threshold: 793650 },
            care: { s2Start: 150000, s2Width: 4000, s2MaxPoints: 15 },
            careCreditAllowed: true, form2441Line5: 'spouse', form2441Line19: 'spouse',
            dcfsaExclusion: 7500,
            eicAllowed: true,
            eic: { phaseoutStart: [18730, 32170, 32170, 32170], phaseoutEnd: [27684, 60787, 68029, 72512] },
            amt: { exemption: 144700, phaseoutStart: 1031900, breakpoint: 252500, sub28: 5050, addBackZeroPoint: null },
            qdcgt: { zeroMax: 102100, fifteenMax: 633600 },
            niitThreshold: 250000,
            addlMedicareThreshold: 250000
          },
          single: {
            brackets: [
              { over: 0, base: 0, rate: 0.10 },
              { over: 12800, base: 1280, rate: 0.12 },
              { over: 52025, base: 5987, rate: 0.22 },
              { over: 109125, base: 18549, rate: 0.24 },
              { over: 208325, base: 42357, rate: 0.32 },
              { over: 264550, base: 60349, rate: 0.35 },
              { over: 661375, base: 199237.75, rate: 0.37 }
            ],
            tcw: [
              { upTo: 109125, rate: 0.22, sub: 5458.50 },
              { upTo: 208325, rate: 0.24, sub: 7641.00 },
              { upTo: 264550, rate: 0.32, sub: 24307.00 },
              { upTo: 661375, rate: 0.35, sub: 32243.50 },
              { upTo: Infinity, rate: 0.37, sub: 45471.00 }
            ],
            stdDeduction: 16600,
            ctcPhaseoutThreshold: 200000,
            saltCap: 40804, saltThreshold: 510050, saltFloor: 10000, saltHalveAfterWorksheet: false,
            nonItemizerCharityMax: 1000,
            itemizedLimitation: { threshold: 661375 },
            care: { s2Start: 75000, s2Width: 2000, s2MaxPoints: 15 },
            careCreditAllowed: true, form2441Line5: 'own', form2441Line19: 'own',
            dcfsaExclusion: 7500,
            eicAllowed: true,
            eic: { phaseoutStart: [11210, 24660, 24660, 24660], phaseoutEnd: [20164, 53277, 60519, 65002] },
            amt: { exemption: 93000, phaseoutStart: 515950, breakpoint: 252500, sub28: 5050, addBackZeroPoint: null },
            qdcgt: { zeroMax: 51050, fifteenMax: 563200 },
            niitThreshold: 200000,
            addlMedicareThreshold: 200000
          },
          hoh: {
            brackets: [
              { over: 0, base: 0, rate: 0.10 },
              { over: 18250, base: 1825, rate: 0.12 },
              { over: 69650, base: 7993, rate: 0.22 },
              { over: 109100, base: 16672, rate: 0.24 },
              { over: 208300, base: 40480, rate: 0.32 },
              { over: 264550, base: 58480, rate: 0.35 },
              { over: 661350, base: 197360, rate: 0.37 }
            ],
            tcw: [
              { upTo: 109100, rate: 0.22, sub: 7330.00 },
              { upTo: 208300, rate: 0.24, sub: 9512.00 },
              { upTo: 264550, rate: 0.32, sub: 26176.00 },
              { upTo: 661350, rate: 0.35, sub: 34112.50 },
              { upTo: Infinity, rate: 0.37, sub: 47339.50 }
            ],
            stdDeduction: 24925,
            ctcPhaseoutThreshold: 200000,
            saltCap: 40804, saltThreshold: 510050, saltFloor: 10000, saltHalveAfterWorksheet: false,
            nonItemizerCharityMax: 1000,
            itemizedLimitation: { threshold: 661350 },
            care: { s2Start: 75000, s2Width: 2000, s2MaxPoints: 15 },
            careCreditAllowed: true, form2441Line5: 'own', form2441Line19: 'own',
            dcfsaExclusion: 7500,
            eicAllowed: true,
            eic: { phaseoutStart: [11210, 24660, 24660, 24660], phaseoutEnd: [20164, 53277, 60519, 65002] },
            amt: { exemption: 93000, phaseoutStart: 515950, breakpoint: 252500, sub28: 5050, addBackZeroPoint: null },
            qdcgt: { zeroMax: 68350, fifteenMax: 598400 },
            niitThreshold: 200000,
            addlMedicareThreshold: 200000
          },
          separate: {
            brackets: [
              { over: 0, base: 0, rate: 0.10 },
              { over: 12800, base: 1280, rate: 0.12 },
              { over: 52025, base: 5987, rate: 0.22 },
              { over: 109125, base: 18549, rate: 0.24 },
              { over: 208325, base: 42357, rate: 0.32 },
              { over: 264550, base: 60349, rate: 0.35 },
              { over: 396825, base: 106645.25, rate: 0.37 }
            ],
            tcw: [
              { upTo: 109125, rate: 0.22, sub: 5458.50 },
              { upTo: 208325, rate: 0.24, sub: 7641.00 },
              { upTo: 264550, rate: 0.32, sub: 24307.00 },
              { upTo: 396825, rate: 0.35, sub: 32243.50 },
              { upTo: Infinity, rate: 0.37, sub: 40180.00 }
            ],
            stdDeduction: 16600,
            ctcPhaseoutThreshold: 200000,
            saltCap: 40804, saltThreshold: 255025, saltFloor: 10000, saltHalveAfterWorksheet: true,
            nonItemizerCharityMax: 1000,
            itemizedLimitation: { threshold: 396825 },
            care: { s2Start: 75000, s2Width: 2000, s2MaxPoints: 15 },   // unused (careCreditAllowed false)
            careCreditAllowed: false, form2441Line5: 'own', form2441Line19: 'otherSpouse',
            dcfsaExclusion: 3750,
            eicAllowed: false,
            eic: { phaseoutStart: [11210, 24660, 24660, 24660], phaseoutEnd: [20164, 53277, 60519, 65002] }, // unused
            amt: { exemption: 72350, phaseoutStart: 515950, breakpoint: 126250, sub28: 2525, addBackZeroPoint: 660650 },
            qdcgt: { zeroMax: 51050, fifteenMax: 316800 },
            niitThreshold: 125000,
            addlMedicareThreshold: 125000
          }
        }
      },
      payroll: {
        ssRate: 0.062, ssBase: 192300, medicareRate: 0.0145,            // R34 Y49 3101(a), (b)(1); Y10
        ssMaxTax: 11922.60,                                             // R34 Y10 x Y9: 192,300 x 6.2%
        nyDblRate: 0.005, nyDblAnnualMax: 31.20,                        // R34 Y25, Y26
        nyPflRate: 0.00452, nyPflMax: 451.81,                           // R34 Y35, Y36
        njUiRate: 0.003825, njWfRate: 0.000425, njUiBase: 46400,        // R34 Y37
        njTdiRate: 0.0024, njFliRate: 0.0024, njTdiFliBase: 177100      // R34 Y37
      },
      ny: {
        tableTiLimit: 65000,                                            // carried over (item 5)
        worksheetAgi: 107650, phaseInWidth: 50000, ws6Agi: 25000000, ws6Rate: 0.109,   // R34 Y55 Part B sec. 8, 601(d-6); Y20
        dependentExemption: 1000,                                       // R34 Y23
        eicRate: 0.30,                                                  // R34 Y21 606(d)
        care: null,                                                     // R34 Y54 Part A sec. 2: as 2026 (set below PARAMS)
        itemized: { peaseRate: 0.03, peaseMaxShare: 0.80 },             // carried over (item 6)
        giftsFollowFederalFloorOption: true,                            // carried over (item 7)
        provisional: true,                                              // spec 18.10.8
        // R34 Y55 Part C sec. 2, 606(c-1)(1-a)(B), (C); Y21; Y34
        escc: { youngChild: 1000, youngMaxAge: 3, olderChild: 500, olderMaxAge: 16, rate: 0.0165, agiStep: 1000 },
        it112rDecimals: 4,                                              // carried over (item 8)
        // schedules: R34 Y55 Part B secs. 2, 4, 6 (601(a), (b), (c)(1)(B)(viii)); worksheets: Y55 601(d-6);
        // tableUsesPublishedBases and wsFirstNumber carried over (item 5); householdCredit (item 9) and
        // itemized thresholds (item 6) carried over (set below PARAMS); standard deduction Y22; IT-216 Y54
        byStatus: {
          joint: {
            schedule: [
              { over: 0, base: 0, rate: 0.038 },
              { over: 17150, base: 652, rate: 0.043 },
              { over: 23600, base: 929, rate: 0.0505 },
              { over: 27900, base: 1146, rate: 0.053 },
              { over: 161550, base: 8229, rate: 0.058 },
              { over: 323200, base: 17605, rate: 0.0685 },
              { over: 2155350, base: 143107, rate: 0.0965 },
              { over: 5000000, base: 417616, rate: 0.103 },
              { over: 25000000, base: 2477616, rate: 0.109 }
            ],
            tableUsesPublishedBases: false,
            wsFirstNumber: 1,
            ws1: { flatRate: 0.053, start: 107650, stop: 157650, tiMax: 161550 },
            wsHigh: [
              { tiOver: 161550, agiOver: 161550, rb: 333, ib: 808 },
              { tiOver: 323200, agiOver: 323200, rb: 1141, ib: 3393 },
              { tiOver: 2155350, agiOver: 2155350, rb: 4534, ib: 60350 },
              { tiOver: 5000000, agiOver: 5000000, rb: 64884, ib: 32500 }
            ],
            stdDeduction: 16050,
            householdCredit: null,
            householdSizePlus: 2, householdCreditUsesBothSpouses: false,
            itemized: null,
            it216Allowed: true, it216Line7: 'spouse',
            escc: { threshold: 110000 }
          },
          single: {
            schedule: [
              { over: 0, base: 0, rate: 0.038 },
              { over: 8500, base: 323, rate: 0.043 },
              { over: 11700, base: 461, rate: 0.0505 },
              { over: 13900, base: 572, rate: 0.053 },
              { over: 80650, base: 4110, rate: 0.058 },
              { over: 215400, base: 11926, rate: 0.0685 },
              { over: 1077550, base: 70983, rate: 0.0965 },
              { over: 5000000, base: 449499, rate: 0.103 },
              { over: 25000000, base: 2509499, rate: 0.109 }
            ],
            tableUsesPublishedBases: true,
            wsFirstNumber: 7,
            ws1: { flatRate: 0.058, start: 107650, stop: 157650, tiMax: 215400 },
            wsHigh: [
              { tiOver: 215400, agiOver: 215400, rb: 568, ib: 2261 },
              { tiOver: 1077550, agiOver: 1077550, rb: 2829, ib: 30172 },
              { tiOver: 5000000, agiOver: 5000000, rb: 33001, ib: 32500 }
            ],
            stdDeduction: 8000,
            householdCredit: null,
            householdSizePlus: 1, householdCreditUsesBothSpouses: false,
            itemized: null,
            it216Allowed: true, it216Line7: 'own',
            escc: { threshold: 75000 }
          },
          hoh: {
            schedule: [
              { over: 0, base: 0, rate: 0.038 },
              { over: 12800, base: 486, rate: 0.043 },
              { over: 17650, base: 695, rate: 0.0505 },
              { over: 20900, base: 859, rate: 0.053 },
              { over: 107650, base: 5457, rate: 0.058 },
              { over: 269300, base: 14833, rate: 0.0685 },
              { over: 1616450, base: 107113, rate: 0.0965 },
              { over: 5000000, base: 433626, rate: 0.103 },
              { over: 25000000, base: 2493626, rate: 0.109 }
            ],
            tableUsesPublishedBases: true,
            wsFirstNumber: 12,
            ws1: { flatRate: 0.058, start: 107650, stop: 157650, tiMax: 269300 },
            wsHigh: [
              { tiOver: 269300, agiOver: 269300, rb: 787, ib: 2827 },
              { tiOver: 1616450, agiOver: 1616450, rb: 3614, ib: 45260 },
              { tiOver: 5000000, agiOver: 5000000, rb: 48874, ib: 32500 }
            ],
            stdDeduction: 11200,
            householdCredit: null,
            householdSizePlus: 1, householdCreditUsesBothSpouses: false,
            itemized: null,
            it216Allowed: true, it216Line7: 'own',
            escc: { threshold: 75000 }
          },
          separate: {
            schedule: null, tableUsesPublishedBases: true, wsFirstNumber: 7, ws1: null, wsHigh: null,   // single (set below PARAMS)
            stdDeduction: 8000,
            householdCredit: null,
            householdSizePlus: 2, householdCreditUsesBothSpouses: true,
            itemized: null,
            it216Allowed: false, it216Line7: 'own',
            escc: { threshold: 55000 }
          }
        }
      },
      nj: {
        tableLimit: 100000, tableBand: 50,                              // carried over (item 16)
        // R34 Y58 N.J.S.54A:3-1, 54A:3-1.1
        personalExemption: 1000, dependentExemption: 1500, collegeExemption: 1000, collegeAgeLimit: 22,
        // schedules R34 Y58 54A:2-1 (as 2026); spouseExemption Y58 54A:3-1 (b) 1.; the other status amounts
        // carried over (item 18). Set below PARAMS.
        byStatus: null,
        ctcMaxAge: 5,                                                   // R34 Y58 C.54A:4-17.1 a.
        ctcTiers: [ { upTo: 30000, amt: 1250 }, { upTo: 40000, amt: 1000 }, { upTo: 50000, amt: 750 },
                    { upTo: 60000, amt: 500 }, { upTo: 80000, amt: 250 } ],
        eitcRate: 0.40,                                                 // R34 Y58 C.54A:4-7 a.(2)(l)
        careTiers: null,                                                // R34 Y58 C.54A:4-17 a.: as 2026 (set below)
        cojDecimals: 7, nrIncomePctDecimals: 4                          // carried over (item 17)
      },
      // R34 Y24 1304(a)(1)(A): rates as 2026; every other New York City value carried over (items 10 to 15).
      nyc: {
        tableLimit: 65000, tableFirstBands: [0, 18, 25, 50, 100], tableBand: 50,
        schoolFixedAgiMax: 250000, schoolRateLow: 0.00171, schoolRateHigh: 0.00228, schoolRateMaxTi: 500000,
        schoolRateAgiMax: 500000,
        eicRampRate: 0.00002, eicRates: null,              // set below PARAMS
        careChildAgeLimit: 4, careTable: null,             // R34 Y54 Part A sec. 4 (age); table set below PARAMS
        elimInvestmentLimit: 10000, elimWidth: 5000,
        provisional: true,                                 // spec 18.10.8
        byStatus: { joint: {}, single: {}, hoh: {}, separate: {} }   // the 2026 values (set below PARAMS)
      },
      // R34 Y31 (rates, exclusion); Y56 Tax Law 1321(a); Y57. provisional: spec 18.10.8
      yonkers: {
        surchargeRate: 0.1675, earningsRate: 0.005,
        exclusion: [ { upTo: 10000, amt: 3000 }, { upTo: 20000, amt: 2000 }, { upTo: 30000, amt: 1000 } ],
        provisional: true
      },
      limits: { k401: 25500, dcfsa: 7500 },              // R34 Y3, Y4; Y11 sec. 70404
      hsa: { selfOnly: 4500, family: 9000, catchUp: 1000 },   // R34 Y5 3.01(1); Y46 223(b)(3)(B)
      healthFsaLimit: 3500,                              // R34 Y1 3.16
      withholding: {
        periodsPerYear: { weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12 },   // R34 Y8 Table 3
        maxChecksLeft: { weekly: 53, biweekly: 27, semimonthly: 24, monthly: 12 },    // R32 CHECK 6 (calendar rule)
        safeHarbourProvisional: true,                      // carried over (item 19)
        fedSafeHarbourPercent: 90, fedNoPenaltyBelow: 1000,   // R34 Y50 6654(d)(1)(B)(i), 6654(e)(1)
        fedLastDueDate: '2028-01-18',                      // R34 9.2: Y50 6654(c)(2), Y51, Y52, IRC 7503
        nySafeHarbourPercent: 90, nyNoPenaltyBelowPerTax: 300,   // carried over (item 19)
        nyLastDueDate: null,                               // not published (item 20; spec 18.10.7)
        njSafeHarbourPercent: 80, njNoPenaltyBelow: 400,   // carried over (item 19)
        njLastDueDate: '2028-01-18'                        // R34 Y40 voucher 4 "JANUARY 18, 2028"
      },
      // Spec 18.10.10: shown verbatim by the page; no calculation reads them.
      provisionalItems: [
        'Federal tax table: where it stops ($100,000 of taxable income)',
        'Federal limit on itemized deductions at the highest incomes: the worksheet rate (5.4%)',
        'Federal earned income credit table: the $50 steps',
        'Federal state and local tax deduction for married couples filing separately: how its limit is halved',
        'New York tax table: where it stops ($65,000 of taxable income) and how its rows are figured',
        'New York itemized deductions at higher incomes: the income limits and rates',
        'New York charitable gifts: the option to apply the federal 0.5% floor',
        'New York credit for tax paid to New Jersey: decimal places of the income share',
        'New York household credit',
        'New York City tax table: where it stops ($65,000 of taxable income) and its rows',
        'New York City school tax credit',
        'New York City earned income credit',
        'New York City child care credit table',
        'New York City income tax elimination credit: income limits, investment income limit and phase-out',
        'New York City household credit',
        'New Jersey tax table: where it stops ($100,000 of taxable income) and its $50 rows',
        'New Jersey decimal places: credit for tax paid to other states, and the nonresident income share',
        'New Jersey no-tax income limits, property tax deduction and credit amounts, and who can take the child tax credit',
        'Penalty-free amounts: the 2027 penalty forms are not published (New York 90% and $300 per tax, New Jersey 80% and $400)',
        'New York\'s last 2027 estimated payment date (no date is shown until it is published)',
        'Form W-4 for 2027 is a draft',
        'IT-2104-I instructions PDF for 2027 not published; the 2027 form and its web instructions are used',
        // Spec 20.7 (K23; research/35 A3): section 19.11 New Jersey tables carried over.
        'New Jersey withholding tables for 2027 not published; the tables in use since October 1, 2020 are used',
        // Spec 21.3.1 (New forms 16; research/37 Q1 = K4, the early release draft): paycheck.fed.w4Step3.
        'Form W-4 for 2027, Step 3: the amounts per child and per other dependent and the income limit are from the draft form',
        // Spec 21.3.5 (State allowances 6; research/39 H4): paycheck.nj.wageChart carried over from the 1-21 form.
        'Form NJ-W4 wage chart for 2027 not published; the chart on the 1-21 form is used'
      ]
    }
  };
  // ---------------------------------------------------------------------------
  // EMPLOYER WITHHOLDING PER PAYCHECK (docs/spec.md section 19): PARAMS[year].paycheck.
  // All amounts in cents. Rates: federal whole percent, New York ten-thousandths,
  // New Jersey thousandths (spec 19.2). Rows are [lower edge, base amount, rate] unless noted.
  // Sources: research/35, source ids K1 to K24 (spec 19.11).
  // ---------------------------------------------------------------------------
  (function () {
    var PER_PERIOD_TABLES_IDENTICAL_2026_2027 = {
      // R35 K14 (2026), K11 and K12 (2027): Tables B and C, per pay period, identical in both years (spec 19.11.2).
      nysTableB: { single: { 52: 14230, 26: 28460, 24: 30835, 12: 61670 }, married: { 52: 15290, 26: 30580, 24: 33125, 12: 66250 } },
      nycTableB: { single: { 52: 9615, 26: 19230, 24: 20835, 12: 41670 }, married: { 52: 10575, 26: 21150, 24: 22915, 12: 45830 } },
      tableC: { 52: 1925, 26: 3850, 24: 4165, 12: 8330 },
      // R35 K14 (2026), K12 (2027): city Method 2 lines [column 1, column 4, column 5], single and married alike (spec 19.11.4).
      nycMethod2: {12: [[0, 205, 0], [66700, 280, 1367], [72500, 325, 1533], [125000, 395, 3233], [208300, 415, 6525], [500000, 425, 18633]],
        24: [[0, 205, 0], [33300, 280, 683], [36200, 325, 767], [62500, 395, 1617], [104200, 415, 3263], [250000, 425, 9317]],
        26: [[0, 205, 0], [30800, 280, 631], [33400, 325, 708], [57700, 395, 1492], [96200, 415, 3012], [230800, 425, 8600]],
        52: [[0, 205, 0], [15400, 280, 315], [16700, 325, 354], [28800, 395, 746], [48100, 415, 1506], [115400, 425, 4300]]},
      // R35 K14, K11: Method 3 rates [at least, rate], the first from the status threshold (spec 19.11 row method3Rates).
      nysMethod3Threshold: { single: 107755000, married: 215535000 },
      nysMethod3Rates: [[0, 1045], [500000000, 1110], [2500000000, 1170]],
      // R35 K14 (2026), K13 (2027): Yonkers resident surcharge 16.75%; nonresident 0.50% and Method 7
      // lines [at least, exemption amount], null = "no tax" (spec 19.11.5).
      yonkers: { residentRate: 1675, nonresidentRate: 5, nonresidentLines: {12: [[0, null], [33300, 25000], [83300, 16700], [166700, 8300], [250000, 0]],
        24: [[0, null], [16700, 12500], [41700, 8300], [83300, 4200], [125000, 0]],
        26: [[0, null], [15400, 11500], [38500, 7700], [76900, 3800], [115400, 0]],
        52: [[0, null], [7700, 5800], [19200, 3800], [38500, 1900], [57700, 0]]} },
      // R35 K22 page 24, K23 (tables of October 1, 2020; no 2027 edition, carried over): NJ allowance
      // per pay period and Rate A to E rows [Over, base amount, rate] (spec 19.11.6).
      nj: { allowance: { 52: 1920, 26: 3840, 24: 4160, 12: 8330 }, rates: {A: {12: [[0, 0, 15], [166700, 2500, 20], [291700, 5000, 39], [333300, 6600, 61], [625000, 24400, 70], [4166700, 272300, 99], [8333300, 684800, 118]],
        24: [[0, 0, 15], [83300, 1300, 20], [145800, 2500, 39], [166700, 3300, 61], [312500, 12200, 70], [2083300, 136200, 99], [4166700, 342400, 118]],
        26: [[0, 0, 15], [76900, 1200, 20], [134600, 2300, 39], [153800, 3100, 61], [288500, 11300, 70], [1923100, 125700, 99], [3846200, 316100, 118]],
        52: [[0, 0, 15], [38500, 577, 20], [67300, 1154, 39], [76900, 1529, 61], [144200, 5635, 70], [961500, 62846, 99], [1923100, 158038, 118]]}, B: {12: [[0, 0, 15], [166700, 2500, 20], [416700, 7500, 27], [583300, 12000, 39], [666700, 15300, 61], [1250000, 50800, 70], [4166700, 255000, 99], [8333300, 667500, 118]],
        24: [[0, 0, 15], [83300, 1250, 20], [208300, 3750, 27], [291700, 5999, 39], [333300, 7625, 61], [625000, 25419, 70], [2083300, 127500, 99], [4166700, 333800, 118]],
        26: [[0, 0, 15], [76900, 1200, 20], [192300, 3500, 27], [269200, 5500, 39], [307700, 7000, 61], [576900, 23500, 70], [1923100, 117700, 99], [3846200, 308100, 118]],
        52: [[0, 0, 15], [38500, 577, 20], [96200, 1731, 27], [134600, 2769, 39], [153800, 3519, 61], [288500, 11731, 70], [961500, 58846, 99], [1923100, 154038, 118]]}, C: {12: [[0, 0, 15], [166700, 2500, 23], [333300, 6333, 28], [416700, 8667, 35], [500000, 11583, 56], [1250000, 53585, 66], [4166700, 246083, 99], [8333300, 658583, 118]],
        24: [[0, 0, 15], [83300, 1250, 23], [166700, 3167, 28], [208300, 4333, 35], [250000, 5792, 56], [625000, 26792, 66], [2083300, 123042, 99], [4166700, 329292, 118]],
        26: [[0, 0, 15], [76900, 1154, 23], [153800, 2923, 28], [192300, 4000, 35], [230800, 5346, 56], [576900, 24731, 66], [1923100, 113577, 99], [3846200, 303962, 118]],
        52: [[0, 0, 15], [38500, 577, 23], [76900, 1462, 28], [96200, 2000, 35], [115400, 2673, 56], [288500, 12365, 66], [961500, 56788, 99], [1923100, 151981, 118]]}, D: {12: [[0, 0, 15], [166700, 2500, 27], [333300, 7000, 34], [416700, 9833, 43], [500000, 13417, 56], [1250000, 55417, 65], [4166700, 245000, 99], [8333300, 657500, 118]],
        24: [[0, 0, 15], [83300, 1250, 27], [166700, 3500, 34], [208300, 4917, 43], [250000, 6708, 56], [625000, 27708, 65], [2083300, 122500, 99], [4166700, 328750, 118]],
        26: [[0, 0, 15], [76900, 1154, 27], [153800, 3231, 34], [192300, 4538, 43], [230800, 6192, 56], [576900, 25577, 65], [1923100, 113077, 99], [3846200, 303462, 118]],
        52: [[0, 0, 15], [38500, 577, 27], [76900, 1615, 34], [96200, 2269, 43], [115400, 3096, 56], [288500, 12788, 65], [961500, 56538, 99], [1923100, 151731, 118]]}, E: {12: [[0, 0, 15], [166700, 2500, 20], [291700, 5000, 58], [833300, 36400, 65], [4166700, 253100, 99], [8333300, 665600, 118]],
        24: [[0, 0, 15], [83300, 1300, 20], [145800, 2500, 58], [416700, 18200, 65], [2083300, 126500, 99], [4166700, 332800, 118]],
        26: [[0, 0, 15], [76900, 1200, 20], [134600, 2300, 58], [384600, 16800, 65], [1923100, 116800, 99], [3846200, 307200, 118]],
        52: [[0, 0, 15], [38500, 577, 20], [67300, 1154, 58], [192300, 8404, 65], [961500, 58404, 99], [1923100, 153596, 118]]}} }
    };
    function paycheckGroup(line1g, fedTables, nysMethod2, nysMethod3Start) {
      var S = PER_PERIOD_TABLES_IDENTICAL_2026_2027;
      return {
        fed: { line1g: line1g, tables: fedTables },
        nys: { tableB: S.nysTableB, tableC: S.tableC, method2: nysMethod2, method3Start: nysMethod3Start,
               method3Threshold: S.nysMethod3Threshold, method3Rates: S.nysMethod3Rates },
        nyc: { tableB: S.nycTableB, tableC: S.tableC, method2: S.nycMethod2 },
        yonkers: S.yonkers,
        nj: S.nj
      };
    }
    // 2026: R35 K3 page 10 (line 1g) and page 12 (Worksheet 1A tables, rows [at least, tentative amount, rate]);
    // R35 K14 pages 17, 19 (State Method 2 lines [column 1, column 4, column 5] and the Method 3 start).
    PARAMS[2026].paycheck = paycheckGroup(
      { joint: 1290000, single: 860000, hoh: 860000 },
      {joint: {standard: [[0, 0, 0], [1930000, 0, 10], [4410000, 248000, 12], [12010000, 1160000, 22], [23070000, 3593200, 24], [42285000, 8204800, 32], [53175000, 11689600, 35], [78800000, 20658350, 37]],
        checkbox: [[0, 0, 0], [1610000, 0, 10], [2850000, 124000, 12], [6650000, 580000, 22], [12180000, 1796600, 24], [21787500, 4102400, 32], [27232500, 5844800, 35], [40045000, 10329175, 37]]}, single: {standard: [[0, 0, 0], [750000, 0, 10], [1990000, 124000, 12], [5790000, 580000, 22], [11320000, 1796600, 24], [20927500, 4102400, 32], [26372500, 5844800, 35], [64810000, 19297925, 37]],
        checkbox: [[0, 0, 0], [805000, 0, 10], [1425000, 62000, 12], [3325000, 290000, 22], [6090000, 898300, 24], [10893800, 2051200, 32], [13616300, 2922400, 35], [32835000, 9648963, 37]]}, hoh: {standard: [[0, 0, 0], [1555000, 0, 10], [3325000, 177000, 12], [8300000, 774000, 22], [12125000, 1615500, 24], [21730000, 3920700, 32], [27175000, 5663100, 35], [65615000, 19117100, 37]],
        checkbox: [[0, 0, 0], [1207500, 0, 10], [2092500, 88500, 12], [4580000, 387000, 22], [6492500, 807750, 24], [11295000, 1960350, 32], [14017500, 2831550, 35], [33237500, 9558550, 37]]}},
      {single: {12: [[0, 390, 0], [70800, 440, 2767], [97500, 515, 3933], [115800, 540, 4883], [672100, 590, 34917], [806700, 703, 42858], [897100, 753, 49217], [1313800, 640, 80608], [1795000, 1144, 111408], [2211700, 735, 159092]],
        24: [[0, 390, 0], [35400, 440, 1383], [48800, 515, 1967], [57900, 540, 2442], [336000, 590, 17458], [403300, 703, 21429], [448500, 753, 24608], [656900, 640, 40304], [897500, 1144, 55704], [1105800, 735, 79546]],
        26: [[0, 390, 0], [32700, 440, 1277], [45000, 515, 1815], [53500, 540, 2254], [310200, 590, 16115], [372300, 703, 19781], [414000, 753, 22715], [606300, 640, 37204], [828500, 1144, 51419], [1020800, 735, 73427]],
        52: [[0, 390, 0], [16300, 440, 638], [22500, 515, 908], [26700, 540, 1127], [155100, 590, 8058], [186200, 703, 9890], [207000, 753, 11358], [303200, 640, 18602], [414200, 1144, 25710], [510400, 735, 36713]]}, married: {12: [[0, 390, 0], [70800, 440, 2767], [97500, 515, 3933], [115800, 540, 4883], [672100, 590, 34917], [806700, 657, 42858], [897100, 707, 48792], [1313800, 801, 78233], [1762900, 640, 114233], [2693300, 1349, 173783], [3110000, 735, 230000], [8979600, 765, 661408]],
        24: [[0, 390, 0], [35400, 440, 1383], [48800, 515, 1967], [57900, 540, 2442], [336000, 590, 17458], [403300, 657, 21429], [448500, 707, 24396], [656900, 801, 39117], [881500, 640, 57117], [1346700, 1349, 86892], [1555000, 735, 115000], [4489800, 765, 330704]],
        26: [[0, 390, 0], [32700, 440, 1277], [45000, 515, 1815], [53500, 540, 2254], [310200, 590, 16115], [372300, 657, 19781], [414000, 707, 22519], [606300, 801, 36108], [813700, 640, 52723], [1243100, 1349, 80208], [1435400, 735, 106154], [4144400, 765, 305265]],
        52: [[0, 390, 0], [16300, 440, 638], [22500, 515, 908], [26700, 540, 1127], [155100, 590, 8058], [186200, 657, 9890], [207000, 707, 11260], [303200, 801, 18054], [406800, 640, 26362], [621500, 1349, 40104], [717700, 735, 53077], [2072200, 765, 152633]]}},
      {single: {12: 8979600, 24: 4489800, 26: 4144400, 52: 2072200}, married: {12: 17961300, 24: 8980600, 26: 8289800, 52: 4144900}});
    // 2027: R35 K1 page 10 and page 12 (final path, equal to draft K2); R35 K11 (State Method 2 and Method 3 start).
    PARAMS[2027].paycheck = paycheckGroup(
      { joint: 1290000, single: 860000, hoh: 860000 },
      {joint: {standard: [[0, 0, 0], [2030000, 0, 10], [4590000, 256000, 12], [12435000, 1197400, 22], [23855000, 3709800, 24], [43695000, 8471400, 32], [54940000, 12069800, 35], [81395000, 21329050, 37]],
        checkbox: [[0, 0, 0], [1660000, 0, 10], [2940000, 128000, 12], [6862500, 598700, 22], [12572500, 1854900, 24], [22492500, 4235700, 32], [28115000, 6034900, 35], [41342500, 10664525, 37]]}, single: {standard: [[0, 0, 0], [800000, 0, 10], [2080000, 128000, 12], [6002500, 598700, 22], [11712500, 1854900, 24], [21632500, 4235700, 32], [27255000, 6034900, 35], [66937500, 19923775, 37]],
        checkbox: [[0, 0, 0], [830000, 0, 10], [1470000, 64000, 12], [3431300, 299350, 22], [6286300, 927450, 24], [11246300, 2117850, 32], [14057500, 3017450, 35], [33898800, 9961888, 37]]}, hoh: {standard: [[0, 0, 0], [1632500, 0, 10], [3457500, 182500, 12], [8597500, 799300, 22], [12542500, 1667200, 24], [22462500, 4048000, 32], [28087500, 5848000, 35], [67767500, 19736000, 37]],
        checkbox: [[0, 0, 0], [1246300, 0, 10], [2158800, 91250, 12], [4728800, 399650, 22], [6701300, 833600, 24], [11661300, 2024000, 32], [14473800, 2924000, 35], [34313800, 9868000, 37]]}},
      {single: {12: [[0, 380, 0], [70800, 430, 2692], [97500, 505, 3842], [115800, 530, 4767], [672100, 580, 34242], [806700, 694, 42050], [897100, 744, 48325], [1313800, 630, 79308], [1795000, 1187, 109625], [2211700, 735, 159092]],
        24: [[0, 380, 0], [35400, 430, 1346], [48800, 505, 1921], [57900, 530, 2383], [336000, 580, 17121], [403300, 694, 21025], [448500, 744, 24163], [656900, 630, 39654], [897500, 1187, 54813], [1105800, 735, 79546]],
        26: [[0, 380, 0], [32700, 430, 1242], [45000, 505, 1773], [53500, 530, 2200], [310200, 580, 15804], [372300, 694, 19408], [414000, 744, 22304], [606300, 630, 36604], [828500, 1187, 50596], [1020800, 735, 73427]],
        52: [[0, 380, 0], [16300, 430, 621], [22500, 505, 887], [26700, 530, 1100], [155100, 580, 7902], [186200, 694, 9704], [207000, 744, 11152], [303200, 630, 18302], [414200, 1187, 25298], [510400, 735, 36713]]}, married: {12: [[0, 380, 0], [70800, 430, 2692], [97500, 505, 3842], [115800, 530, 4767], [672100, 580, 34242], [806700, 647, 42050], [897100, 697, 47900], [1313800, 792, 76925], [1762900, 630, 112475], [2693300, 1414, 171092], [3110000, 735, 229992], [8979600, 765, 661408]],
        24: [[0, 380, 0], [35400, 430, 1346], [48800, 505, 1921], [57900, 530, 2383], [336000, 580, 17121], [403300, 647, 21025], [448500, 697, 23950], [656900, 792, 38463], [881500, 630, 56238], [1346700, 1414, 85546], [1555000, 735, 114996], [4489800, 765, 330704]],
        26: [[0, 380, 0], [32700, 430, 1242], [45000, 505, 1773], [53500, 530, 2200], [310200, 580, 15804], [372300, 647, 19408], [414000, 697, 22108], [606300, 792, 35504], [813700, 630, 51912], [1243100, 1414, 78965], [1435400, 735, 106150], [4144400, 765, 305265]],
        52: [[0, 380, 0], [16300, 430, 621], [22500, 505, 887], [26700, 530, 1100], [155100, 580, 7902], [186200, 647, 9704], [207000, 697, 11054], [303200, 792, 17752], [406800, 630, 25956], [621500, 1414, 39483], [717700, 735, 53075], [2072200, 765, 152633]]}},
      {single: {12: 8979600, 24: 4489800, 26: 4144400, 52: 2072200}, married: {12: 17961300, 24: 8980600, 26: 8289800, 52: 4144900}});
    // Spec 20.7 (page only): the direction of the simple route's error at the same pay. 2027: research/35 answers 1
    // to 5 (B1.4, B2.4); 2026: null, no research compares 2026 with 2025 paychecks.
    PARAMS[2026].paycheck.samePayTakesOutLess = null;
    PARAMS[2027].paycheck.samePayTakesOutLess = true;
    // Spec 21.3.2 (New forms 16): Form W-4 Step 3 as the form prints it, in cents. Data only: the page and the comparison
    // harness read it, no function here does. Both editions: "If your total income will be $200,000 or less ($400,000 or less
    // if married filing jointly)", "qualifying children under age 17", "other dependents by $500".
    PARAMS[2026].paycheck.fed.w4Step3 = {
      perChild: 220000,                                    // R37 Q2 (K5) page 1 "Multiply the number of qualifying children under age 17 by $2,200"
      perOtherDependent: 50000,                            // R37 Q2 page 1 "Multiply the number of other dependents by $500"
      childAgeLimit: 17,                                   // R37 Q2 page 1 "under age 17"; page 2 "under age 17 as of December 31"
      incomeLimit: { joint: 40000000, single: 20000000, hoh: 20000000, separate: 20000000 }   // R37 Q2 page 1 income condition
    };
    PARAMS[2027].paycheck.fed.w4Step3 = {
      perChild: 230000,                                    // R37 Q1 (K4, draft; provisional item 24) page 2 "by $2,300"
      perOtherDependent: 50000,                            // R37 Q1 page 2 "Multiply the number of other dependents by $500"
      childAgeLimit: 17,                                   // R37 Q1 page 2 "under age 17"; page 4 "under age 17 as of December 31"
      incomeLimit: { joint: 40000000, single: 20000000, hoh: 20000000, separate: 20000000 }   // R37 Q1 page 2 income condition
    };
    // Spec 21.3.5 (State allowances 6): the Form IT-2104 worksheet figures and the Form NJ-W4 wage chart, in cents. Data only: the
    // page and the comparison harness read them, no function here does. stdDeductionTable is the worksheet's printed table, not the law's.
    PARAMS[2026].paycheck.ny = { it2104Worksheet: {
      perSmallCredit: 1,                                   // R39 H3 page 4 "For lines 7, 8, and 9, enter 1 for each credit you expect to claim on your state return."
      perLargeCredit: 3,                                   // R39 H3 page 4 "For lines 10, 11, and 12, enter 3 for each credit you expect to claim on your state return."
      nycSchool: 2,                                        // R39 H3 page 4 line 13 "If you expect to be a resident of New York City for any part of the tax year, enter 2."
      hohOneJob: 2,                                        // R39 H3 page 4 line 15 "Head of household status and only one job: If applicable, enter 2."
      unit: 100000,                                        // R39 H3 page 4 lines 16 and 23 "Divide ... by $1,000. Drop any fraction"
      stdDeductionTable: { joint: 1605000, single: 800000, hoh: 1120000, separate: 800000 },   // R39 H3 page 4 table: "Married filing jointly $16,050", "Single (cannot be claimed as a dependent) $8,000", "Head of household $11,200", "Married filing separate returns $8,000"
      nonwageThreshold: 100000,                            // R39 H3 "If you have more than $1,000 of income from sources other than wages"
      nonwageUnit: 100000,                                 // R39 H3 "by one for each $1,000 of nonwage income"
      copyAbove: 14                                        // R39 H3 "If you claim more than 14 allowances, your employer must send a copy of your Form IT-2104"
    } };
    PARAMS[2027].paycheck.ny = { it2104Worksheet: {
      perSmallCredit: 1,                                   // R39 H2 (final) "For lines 7, 8, and 9, enter 1 for each credit you expect to claim on your state return."
      perLargeCredit: 3,                                   // R39 H2 "For lines 10, 11, and 12, enter 3 for each credit you expect to claim on your state return."
      nycSchool: 2,                                        // R39 H2 line 13 "If you expect to be a resident of New York City for any part of the tax year, enter 2."
      hohOneJob: 2,                                        // R39 H2 line 15 "Head of household status and only one job: If applicable, enter 2."
      unit: 100000,                                        // R39 H2 lines 16 and 23 "Divide this estimate by $1,000. Drop any fraction"; "Divide line 22 by $1,000"
      stdDeductionTable: { joint: 1605000, single: 800000, hoh: 1120000, separate: 800000 },   // R39 H2 table: "Married filing jointly $16,050", "Single (cannot be claimed as a dependent) $8,000", "Head of household $11,200", "Married filing separate returns $8,000"
      nonwageThreshold: 100000,                            // R39 H2 "If you have more than $1,000 of income from sources other than wages"
      nonwageUnit: 100000,                                 // R39 H2 "by one for each $1,000 of nonwage income"
      copyAbove: 14                                        // R39 H2 "If you claim more than 14 allowances, your employer must send a copy of your Form IT-2104"
    } };
    // R39 H4 page 1 (NJ-W4 1-21), Instruction A, "WAGE CHART": rows "YOUR WAGES", columns "Total of All Other Wages", the same ten
    // bands [min, max] in cents with both ends included ("10,001 / 20,000" ... "OVER 90,000"); cells row by row, letter by column.
    function njWageChartH4() {
      return {
        bands: [[0, 1000000], [1000100, 2000000], [2000100, 3000000], [3000100, 4000000], [4000100, 5000000],   // R39 H4 "0 / 10,000" to "40,001 / 50,000"
          [5000100, 6000000], [6000100, 7000000], [7000100, 8000000], [8000100, 9000000], [9000001, null]],      // R39 H4 "50,001 / 60,000" to "OVER 90,000"
        cells: [
          'BBBBBBBBBB',                                    // R39 H4 your wages 0 to 10,000
          'BBBBCCCCCC',                                    // R39 H4 10,001 to 20,000
          'BBBAADDDDD',                                    // R39 H4 20,001 to 30,000
          'BBAAAAAEEE',                                    // R39 H4 30,001 to 40,000
          'BCAAAAAEEE',                                    // R39 H4 40,001 to 50,000
          'BCDAAAEEEE',                                    // R39 H4 50,001 to 60,000
          'BCDAAEEEEE',                                    // R39 H4 60,001 to 70,000
          'BCDEEEEEEE',                                    // R39 H4 70,001 to 80,000
          'BCDEEEEEEE',                                    // R39 H4 80,001 to 90,000
          'BCDEEEEEEE'                                     // R39 H4 over 90,000
        ]
      };
    }
    // Each year its own nj group (the Rate A to E tables stay the shared 19.11.6 ones), so the two charts are separate objects.
    var NJ_TABLES = PER_PERIOD_TABLES_IDENTICAL_2026_2027.nj;
    PARAMS[2026].paycheck.nj = { allowance: NJ_TABLES.allowance, rates: NJ_TABLES.rates,
      wageChart: njWageChartH4() };                        // R39 H4 (1-21 form, the edition in force)
    PARAMS[2027].paycheck.nj = { allowance: NJ_TABLES.allowance, rates: NJ_TABLES.rates,
      wageChart: njWageChartH4() };                        // R39 H4 carried over: no newer NJ-W4 (provisional item 25)
  })();
  (function () {
    var Y25 = PARAMS[2025], Y26 = PARAMS[2026];
    // R16 sec 2.2, 2.3: single and separate share one schedule, one tax table column and worksheets 7 to 11.
    [Y25, Y26].forEach(function (Y) {
      var s = Y.ny.byStatus.single, m = Y.ny.byStatus.separate;
      m.schedule = s.schedule; m.ws1 = s.ws1; m.wsHigh = s.wsHigh;
    });
    // R16 sec 4: head of household uses table 2 (the joint table); R09 sec 3 / R03 UNVERIFIED 4 and R16 sec 4
    // (S16 unamended): the 2026 household credit tables are the 2025 tables.
    Y25.ny.byStatus.hoh.householdCredit = Y25.ny.byStatus.joint.householdCredit;
    ['joint', 'single', 'hoh', 'separate'].forEach(function (st) {
      Y26.ny.byStatus[st].householdCredit = Y25.ny.byStatus[st].householdCredit;
    });
    // R15 S1 p.63, S13 54A:2-1: head of household uses Table B (joint), separate uses Table A (single).
    Y25.nj.byStatus.hoh.schedule = Y25.nj.byStatus.joint.schedule;
    Y25.nj.byStatus.separate.schedule = Y25.nj.byStatus.single.schedule;
    Y26.nj.byStatus = Y25.nj.byStatus;                // R15 answer 9, S2 diff: same in 2025 and 2026
    Y26.nj.careTiers = Y25.nj.careTiers;
    // R19 S1 p.40, table 5, S5: separate uses the single schedule; head of household the joint household table and
    // the single elimination column. 2026 New York City: the 2025 values except the elimination thresholds (R19 S9 to
    // S12, A1; draft [OPEN 16], [OPEN 17]).
    var n25 = Y25.nyc.byStatus, n26 = Y26.nyc.byStatus;
    n25.separate.schedule = n25.single.schedule;
    n25.hoh.householdCredit = n25.joint.householdCredit;
    n25.hoh.elimThresholds = n25.single.elimThresholds;
    n25.separate.elimThresholds = n25.single.elimThresholds;
    n26.hoh.elimThresholds = n26.single.elimThresholds;
    n26.separate.elimThresholds = n26.single.elimThresholds;
    ['joint', 'single', 'hoh', 'separate'].forEach(function (st) {
      ['schedule', 'householdCredit', 'schoolFixed', 'schoolRateT1', 'schoolRateBase'].forEach(function (k) {
        n26[st][k] = n25[st][k];
      });
    });
    Y26.nyc.eicRates = Y25.nyc.eicRates;
    Y26.nyc.careTable = Y25.nyc.careTable;
    // Spec 18.10: the 2027 rows marked "as 2026" (unchanged by law or carried over).
    var Y27 = PARAMS[2027], n27 = Y27.nyc.byStatus;
    var m27 = Y27.ny.byStatus.separate, s27 = Y27.ny.byStatus.single;
    m27.schedule = s27.schedule; m27.ws1 = s27.ws1; m27.wsHigh = s27.wsHigh;
    Y27.ny.care = Y26.ny.care;
    ['joint', 'single', 'hoh', 'separate'].forEach(function (st) {
      Y27.ny.byStatus[st].householdCredit = Y26.ny.byStatus[st].householdCredit;
      Y27.ny.byStatus[st].itemized = Y26.ny.byStatus[st].itemized;
      ['schedule', 'householdCredit', 'schoolFixed', 'schoolRateT1', 'schoolRateBase', 'elimThresholds'].forEach(function (k) {
        n27[st][k] = n26[st][k];
      });
    });
    Y27.nj.byStatus = Y26.nj.byStatus;
    Y27.nj.careTiers = Y26.nj.careTiers;
    Y27.nyc.eicRates = Y26.nyc.eicRates;
    Y27.nyc.careTable = Y26.nyc.careTable;
  })();

  // ---------------------------------------------------------------------------
  // FILING STATUS
  // ---------------------------------------------------------------------------
  // Draft spec sections 1 and 2: the returns each status builds. This is the only place the code looks at the
  // status itself (how many returns, who is on each, whether the both-itemize-or-neither pair rule applies);
  // every amount and rule flag is read from PARAMS[year].<group>.byStatus[status].
  var STATUS_LAYOUT = {
    joint: { returns: [[0, 1]], dropsSpouse2: false, pairRule: false, needsQualifyingPerson: false },
    single: { returns: [[0]], dropsSpouse2: true, pairRule: false, needsQualifyingPerson: false },
    hoh: { returns: [[0]], dropsSpouse2: true, pairRule: false, needsQualifyingPerson: true },
    separate: { returns: [[0], [1]], dropsSpouse2: false, pairRule: true, needsQualifyingPerson: false }
  };
  var STATUS_GROUPS = ['fed', 'ny', 'nj', 'nyc'];

  // ---------------------------------------------------------------------------
  // HOME (where the household lives all year)
  // ---------------------------------------------------------------------------
  // NY residents draft sections 1 and 2: the returns each home builds. This is the only place the code looks at the
  // home itself. nyResident: IT-201 on every return (else IT-203 when a person works in New York); njResident: NJ-1040
  // on every return (else NJ-1040NR when a person works in New Jersey); nycResident: city lines 47 to 70a;
  // yonkersResident: the IT-201 line 55 surcharge, and no Y-203 for its own residents; credit: which state credits
  // the other ('NJ-COJ': New Jersey credits New York and Yonkers; 'IT-112-R': New York credits New Jersey).
  var HOME_LAYOUT = {
    NJ: { nyResident: false, njResident: true, nycResident: false, yonkersResident: false, credit: 'NJ-COJ' },
    NY: { nyResident: true, njResident: false, nycResident: false, yonkersResident: false, credit: 'IT-112-R' },
    NYC: { nyResident: true, njResident: false, nycResident: true, yonkersResident: false, credit: 'IT-112-R' },
    Yonkers: { nyResident: true, njResident: false, nycResident: false, yonkersResident: true, credit: 'IT-112-R' }
  };
  var DEFAULT_HOME = 'NJ';

  // One status's view of a year: each group's common values overlaid with byStatus[status]; an object value
  // that both define (eic, amt, qdcgt, care, itemized, itemizedLimitation) is merged one level deep.
  function overlayStatus(group, status) {
    var out = {}, st = group.byStatus[status], k;
    for (k in group) if (k !== 'byStatus') out[k] = group[k];
    for (k in st) {
      var a = out[k], b = st[k];
      var bothObjects = a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b);
      out[k] = bothObjects ? Object.assign({}, a, b) : b;
    }
    return out;
  }
  var statusCache = {};
  function statusParams(year, status) {
    var key = year + '|' + status;
    if (!statusCache[key]) {
      var Y = PARAMS[year], view = {};
      for (var g in Y) view[g] = STATUS_GROUPS.indexOf(g) >= 0 ? overlayStatus(Y[g], status) : Y[g];
      statusCache[key] = view;
    }
    return statusCache[key];
  }
  // Joint aliases at group level (PARAMS[y].fed.brackets, PARAMS[y].nj.noTaxGrossThreshold, ...) for callers
  // written before filing statuses (the page's njNoTaxLine, table checks, tests); the engine reads statusParams.
  Object.keys(PARAMS).forEach(function (y) {
    STATUS_GROUPS.forEach(function (g) {
      var joint = overlayStatus(PARAMS[y][g], 'joint');
      for (var k in joint) PARAMS[y][g][k] = joint[k];
    });
  });

  // Spec 18.10.11: the years with a PARAMS entry, for the unknown-year message ("2025, 2026 or 2027").
  var SUPPORTED_YEARS_TEXT = (function (ys) {
    return ys.length > 1 ? ys.slice(0, -1).join(', ') + ' or ' + ys[ys.length - 1] : ys.join('');
  })(Object.keys(PARAMS));

  // R09 sec 1c (IRC 152(c)(3)(A)): EIC qualifying child is under 19, or a student under 24.
  var EIC_CHILD_AGE_LIMIT = 19, EIC_STUDENT_AGE_LIMIT = 24;
  // Federal and state loop limit per run of rules L2 to L4 (research 27 rule L7; NY residents draft ruling 12).
  var ITERATION_LIMIT = 100;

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

  // R01 sec 4 / R08 Part 2 item 2: Schedule A SALT worksheet, no internal rounding. A separate return halves
  // line 9 before comparing with line 5d (R14 S9 line 10, S30 164(b)(7); draft [OPEN 5]: line 5e rounded once).
  function saltLimit(line5d, magi, F) {
    var div = F.saltHalveAfterWorksheet ? 2 : 1;
    if (line5d <= F.saltFloor / div) return roundHalfUp(line5d);
    var l8 = F.saltCap - F.saltPhaseRate * max0(magi - F.saltThreshold);
    var l9 = Math.max(l8, F.saltFloor);
    return roundHalfUp(Math.min(l9 / div, line5d));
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
  // R16 S3: the single / separate and head of household columns use the published bases at the midpoint.
  function nyTableTax(ti, N) {
    var m = nyTableMidpoint(ti);
    return roundHalfUp(N.tableUsesPublishedBases ? nySchedulePublished(m, N) : nyScheduleExact(m, N));
  }

  // R03 2.1 and sec 3: IT-203 line 38 (full-year-resident basis), returns {tax, method, lines}.
  function nyLine38(ti, nyagi, N) {
    if (nyagi <= N.worksheetAgi) {
      if (ti < N.tableTiLimit) return { tax: nyTableTax(ti, N), method: 'table' };
      return { tax: roundHalfUp(nySchedulePublished(ti, N)), method: 'rate schedule' };
    }
    if (nyagi > N.ws6Agi) return { tax: roundHalfUp(ti * N.ws6Rate), method: 'worksheet ' + (N.wsFirstNumber + N.wsHigh.length + 1) };
    var L = {};
    if (ti <= N.ws1.tiMax) {
      L[1] = nyagi; L[2] = ti; L[3] = ti * N.ws1.flatRate;
      if (nyagi >= N.ws1.stop) { L[9] = L[3]; }
      else {
        L[4] = nySchedulePublished(ti, N); L[5] = L[3] - L[4]; L[6] = nyagi - N.ws1.start;
        L[7] = r4(L[6] / N.phaseInWidth); L[8] = L[5] * L[7]; L[9] = L[4] + L[8];
      }
      return { tax: roundHalfUp(L[9]), method: 'worksheet ' + N.wsFirstNumber, lines: L };
    }
    var ws = null, idx = 0;
    for (var i = 0; i < N.wsHigh.length; i++) if (ti > N.wsHigh[i].tiOver) { ws = N.wsHigh[i]; idx = N.wsFirstNumber + i + 1; }
    L[1] = nyagi; L[2] = ti; L[3] = nySchedulePublished(ti, N); L[4] = ws.rb; L[5] = ws.ib;
    L[6] = nyagi - ws.agiOver; L[7] = Math.min(L[6], N.phaseInWidth); L[8] = r4(L[7] / N.phaseInWidth);
    L[9] = L[5] * L[8]; L[10] = L[3] + L[4] + L[9];
    return { tax: roundHalfUp(L[10]), method: 'worksheet ' + idx, lines: L };
  }

  // R09 sec 3 household credit table 2 (MFJ), keyed on federal AGI and household size; R16 sec 4 tables 1 and 3
  // for the other statuses (N.householdCredit is the status table).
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

  // R09 sec 2 IT-216 (2025): lines 3a to 14 for one return (IT-203 line 41 at a NJ home; IT-201 line 64 state part,
  // NY residents draft section 8B.3). agi = line 9 (federal AGI), nyagi = line 13 (IT-203 line 32 / IT-201 line 33).
  // Earned income: each person's share of Form 1040 line 1z (IT-203 line 1 federal column, IT-201 line 1).
  function it216Credit(R, agi, nyagi, N) {
    var care = { 14: 0 };
    if (N.care.standalone || !N.it216Allowed || R.careKids === 0) return care;
    var NC = N.care, cap = NC.caps[Math.min(R.careKids, 5) - 1];
    var nyEarned = [R.ownWages[0], N.it216Line7 === 'spouse' ? R.ownWages[1] : R.ownWages[0]];
    care['3a'] = R.qualifiedCare;
    if (R.dcfsa > 0) {                               // Worksheet 1 (benefits received)
      var w1 = {};
      w1[7] = Math.min(roundHalfUp(R.dcfsa), R.qualifiedCare);
      w1[8] = nyEarned[0]; w1[9] = nyEarned[1];
      w1[10] = Math.min(w1[7], w1[8], w1[9]);
      w1[11] = NC.worksheet1PlanMax;
      w1[12] = cap;
      w1[13] = Math.min(w1[10], w1[11]);
      w1[14] = w1[12] - w1[13];
      w1[15] = max0(R.qualifiedCare - w1[13]);
      w1[16] = w1[14] > 0 ? Math.min(w1[14], w1[15]) : 0;
      care.worksheet1 = w1; care['3b'] = w1[16];
    }
    care[5] = Math.min(care['3a'], cap, care['3b'] === undefined ? Infinity : care['3b']);
    care[6] = nyEarned[0]; care[7] = nyEarned[1];
    care[8] = max0(Math.min(care[5], care[6], care[7]));
    care[9] = agi;
    care[10] = nyCareLine10(care[9], NC);
    care[11] = roundHalfUp(care[8] * care[10]); care[12] = care[11];
    care[13] = nyCareDecimal(nyagi, NC);
    care[14] = roundHalfUp(care[12] * care[13]);
    return care;
  }

  // NY residents draft section 8B.4 (R18 S17 Tax Law 606(c-2)): 2026 resident credit, refundable. nyagi = IT-201
  // line 33. Expenses exclude dependent care FSA money ((D)(ii)); earned income cap: one person's federal wages,
  // joint the lesser of the two ((C), [OPEN 6]); percentage not rounded; reduction per full 1,000 over the start.
  function nyCare2026(R, nyagi, N) {
    var C = N.care, d = { kids: R.careKids, credit: 0 };
    if (!C.standalone || !N.it216Allowed || R.careKids === 0) return d;
    // Ruling 1: cost inputs in whole dollars, as on IT-216 (qualifiedCare is already rounded).
    d.expenses = max0(R.qualifiedCare - roundHalfUp(R.dcfsa));
    d.cap = C.caps[Math.min(R.careKids, C.caps.length) - 1];
    d.earned = R.ownWages.length > 1 ? Math.min(R.ownWages[0], R.ownWages[1]) : R.ownWages[0];
    d.capped = max0(Math.min(d.expenses, d.cap, d.earned));
    d.pct = Math.max(C.floorPct, C.maxPct - C.phasePerDollar * max0(nyagi - C.startAgi));
    d.before = roundHalfUp(d.capped * d.pct);
    d.reduction = C.highPerThousand * Math.floor(max0(nyagi - C.highStart) / C.highStep);
    d.credit = max0(d.before - d.reduction);
    return d;
  }

  // The state child care credit of a resident return (IT-201 line 64 state part): IT-216 (2025) or 606(c-2) (2026),
  // chosen by PARAMS[year].ny.care.standalone. line14 is the amount the city credit and the Yonkers worksheet read.
  function nyResidentCare(R, agi, nyagi, N) {
    if (N.care.standalone) { var d = nyCare2026(R, nyagi, N); return { line14: d.credit, c2: d }; }
    var c = it216Credit(R, agi, nyagi, N);
    return { line14: c[14], it216: c };
  }

  // NY residents draft section 8B.1 (R18 S6, S7): IT-213 Empire State child credit on the return's dependents.
  function esccCredit(deps, fagi, N) {
    var E = N.escc, L = {};
    L[1] = deps.filter(function (x) { return x.age <= E.youngMaxAge; }).length; L[2] = L[1] * E.youngChild;
    L[3] = deps.filter(function (x) { return x.age > E.youngMaxAge && x.age <= E.olderMaxAge; }).length;
    L[4] = L[3] * E.olderChild;
    L[5] = L[2] + L[4];
    L[6] = max0(Math.floor(fagi / E.agiStep) * E.agiStep);   // R18 S7 line 6: rounded down to the nearest 1,000
    L[7] = max0(L[6] - E.threshold);
    L[8] = roundHalfUp(L[7] * E.rate);
    L[9] = max0(L[5] - L[8]);
    return L;
  }

  // NY residents draft section 8B.2 (R18 S8, S9): IT-215 for a resident. Worksheet B line 2 = IT-112-R line 30.
  function it215Resident(fedEic, line39, it112rLine30, line40, N) {
    var t = { 10: fedEic, 11: N.eicRate };
    t[12] = roundHalfUp(t[10] * t[11]);
    t.wsB = { 1: line39, 2: it112rLine30 }; t.wsB[5] = max0(t.wsB[1] - t.wsB[2]);
    t[13] = t.wsB[5]; t[14] = line40;
    t[15] = Math.min(t[13], t[14]);
    t[16] = max0(t[12] - t[15]);
    return t;
  }

  // NY residents draft section 8E.1 (R19 S1 line 55 worksheet, B1): the Yonkers resident surcharge on an IT-201 whose
  // line 46 and refundable state credits are given (lines c, f to i, k are 0 in scope). Floored at 0 [OPEN 8].
  function yonkersSurchargeOf(line46, line63, line64, line65, Y) {
    var m = line46 - line63 - line64 - line65;
    return line46 > 0 ? roundHalfUp(max0(m) * Y.surchargeRate) : 0;
  }

  // NY residents draft section 8E.2 (R19 S23, B2): Form Y-203 for each Yonkers worker on the return, then the cap C.
  // workers = [{ index, fedWagesRaw }].
  function yonkersEarnings(workers, capC, Y) {
    var d = { people: [], sum: 0, cap: capC };
    workers.forEach(function (w) {
      var L = { index: w.index };
      L[1] = roundHalfUp(w.fedWagesRaw); L[3] = L[1]; L['3b'] = L[3];
      L[4] = tierLookup(L['3b'], Y.exclusion, 'amt');
      L[5] = max0(L['3b'] - L[4]);
      L[6] = roundHalfUp(L[5] * Y.earningsRate);
      d.people.push(L); d.sum += L[6];
    });
    d.tax = Math.min(d.sum, capC);
    d.capped = d.tax < d.sum;
    return d;
  }

  // NY residents draft section 8D (R19 S1 lines 47 to 70a, A1, A2): New York City tax and credits for one return.
  // it201 = the return's IT-201 lines; stateCare = IT-201 line 64 state part (IT-216 line 14 or 606(c-2)).
  function nycSchedule(x, C) { return nySchedulePublished(x, C); }
  function nycTableMidpoint(x, C) {
    var b = C.tableFirstBands;
    for (var i = 1; i < b.length; i++) if (x < b[i]) return (b[i - 1] + b[i]) / 2;
    return Math.floor(x / C.tableBand) * C.tableBand + C.tableBand / 2;
  }
  function nycTax(x, C) {
    return roundHalfUp(nycSchedule(x < C.tableLimit ? nycTableMidpoint(x, C) : x, C));
  }
  function nycEicRate(nyagi, C) {
    for (var i = 0; i < C.eicRates.length; i++) {
      var row = C.eicRates[i];
      if (nyagi < row.under) return row.rampFrom === null ? row.rate : r4(row.rate - r4((nyagi - row.rampFrom) * C.eicRampRate));
    }
    return 0;
  }
  function nycElimThreshold(n, C) { return C.elimThresholds[Math.min(n, C.elimThresholds.length) - 1]; }
  // IT-270 income tax elimination credit (R19 S5, S8; draft section 8D.1); null when a gate fails. Line 11 is 0
  // when the excess is over 5,000 or the base (line 54 - city care - city EIC) is at most 0.
  function nycElimination(agi, nDeps, investment, line54, cityCare, cityEic, C) {
    if (!(nDeps >= 1 && investment <= C.elimInvestmentLimit && line54 > 0)) return null;
    var el = { 1: agi, 2: nycElimThreshold(nDeps, C) };
    el[3] = max0(el[1] - el[2]);
    el[11] = 0;
    if (el[3] <= C.elimWidth) {
      el[4] = C.elimWidth - el[3]; el[5] = r4(el[4] / C.elimWidth);
      el[6] = line54; el[7] = cityCare; el[8] = cityEic; el[9] = el[7] + el[8]; el[10] = el[6] - el[9];
      el[11] = el[10] > 0 ? roundHalfUp(el[10] * el[5]) : 0;
    }
    return el;
  }
  function nycReturn(R, it201, stateCare, C) {
    var L = {}, agi = R.agi;
    L[47] = it201[38];
    L['47a'] = nycTax(L[47], C);
    L[48] = Math.min(nyHouseholdCredit(R.nyHousehold.income, R.nyHousehold.size, C), L['47a']);
    L[49] = max0(L['47a'] - L[48]); L[52] = L[49]; L[54] = L[52];
    L[69] = agi <= C.schoolFixedAgiMax ? C.schoolFixed : 0;
    L['69a'] = L[47] > C.schoolRateMaxTi || agi > C.schoolRateAgiMax ? 0
      : L[47] <= C.schoolRateT1 ? roundHalfUp(C.schoolRateLow * L[47])
      : roundHalfUp(C.schoolRateBase + C.schoolRateHigh * (L[47] - C.schoolRateT1));
    L.eicRate = R.fedEic > 0 ? nycEicRate(it201[33], C) : 0;
    L[70] = R.fedEic > 0 ? roundHalfUp(R.fedEic * L.eicRate) : 0;
    // IT-216 Worksheet 2: expenses assumed split equally among the return's children under 13 [OPEN 15].
    var under4 = R.deps.filter(function (x) { return x.age < C.careChildAgeLimit; }).length;
    var pct = nyCareTableLookup(agi, C.careTable), w2 = null;
    L.care = 0;
    if (under4 > 0 && stateCare > 0 && pct > 0) {
      w2 = { 1: stateCare, 2: under4, 3: R.careKids };
      w2[4] = r4(Math.min(1, under4 / R.careKids));
      w2[5] = w2[1] * w2[4];
      w2[6] = pct;
      w2[7] = roundHalfUp(w2[5] * w2[6]);
      L.care = w2[7];
    }
    // Ruling 9 (R19 S8 line D): Form 1040 lines 2b + 3b + line 7 if more than zero, each as its rounded form line.
    var el = nycElimination(agi, R.deps.length, R.line2b + R.line3b + max0(R.line7), L[54], L.care, L[70], C);
    L['70a'] = el ? el[11] : 0;
    var tax = L[54] - L.care - L[69] - L['69a'] - L[70] - L['70a'];
    return { L: L, worksheet2: w2, it270: el, tax: tax };
  }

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

  // R04 4 (Worksheet H) and 7a (Worksheet I): property tax deduction vs $50 credit with COJ. J is the status view
  // (R15 sec 5: cap, credit and compare amount by status); a.propertyTax is this return's line 40a before rounding.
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
  // A one-person status has one person, so no family split (draft spec section 3, R14 Table 11, S18; R12 Table A).
  function hsaLegalClamp(input, P, year, num, warn, onePerson) {
    var H = P.hsa;
    var coverage = input.hsaCoverage === 'self' ? 'self' : 'family';
    function quietNum(v) {                       // num() without warnings (salary warnings come later, in order)
      if (v === null || v === undefined || v === '') return 0;
      v = Number(v);
      return isFinite(v) && v > 0 ? v : 0;
    }
    var sps = [0, 1].map(function (i) {
      var s = (input.spouses && input.spouses[i]) || {};
      var tag = spouseTag(i);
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
    if (onePerson) {
      var x = sps[0], base = coverage === 'self' ? H.selfOnly : H.family, label = coverage === 'self' ? 'self-only' : 'family';
      var lim1 = base + (x.age55 ? H.catchUp : 0);
      x.allowed = Math.min(x.c, lim1);
      if (x.allowed < x.c) {
        warn(x.tag + ' HSA above the ' + year + ' ' + label + ' limit of $' + lim1 +
             (x.age55 ? ' ($' + base + ' plus the $' + H.catchUp + ' age 55 catch-up)' : '') + '; reduced to $' + lim1 + '.' + tail);
      }
      sps[1].allowed = 0;
    } else if (coverage === 'self') {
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

  function spouseTag(i) { return i === 0 ? 'Spouse 1' : 'Spouse 2'; }
  function withThousands(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  // Draft spec section 2: claimedBy and childcareSpouse accept the numbers 0 or 1 only.
  function zeroOrOne(v) { return v === 0 || v === 1 ? v : null; }

  // ---------------------------------------------------------------------------
  // EXTRA SOCIAL SECURITY (docs/spec.md section 17): exact BigInt cents throughout.
  // ---------------------------------------------------------------------------
  // Spec 17.3 (SS 7): a page choice, the same every year, shared by notes S2 and S3.
  var SS_CHECK_TOLERANCE_CENTS = 100;

  // Spec 17.3 check S1: blank is null; a non-number is blank with W1; a negative number is 0 with W2; else Cents.
  function cleanSocialSecurityWithheld(v, tag, warn) {
    if (isBlankEntry(v)) return null;
    if (!isFiniteNumber(v)) { warn(tag + ' Social Security withheld is not a number; left blank.'); return null; }
    if (v < 0) { warn(tag + ' Social Security withheld was negative; set to 0.'); return B0; }
    return toCentsInt(v);
  }

  // Exact decimal value of a JavaScript number from its shortest string: { n: BigInt, e: exponent of ten }.
  function exactDecimal(x) {
    var m = /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/.exec(String(x));
    var n = big(m[2] + (m[3] || ''));
    return { n: m[1] ? -n : n, e: (m[4] ? Number(m[4]) : 0) - (m[3] || '').length };
  }

  // n x 10^e x 10^shift, rounded half up to an integer (n >= 0).
  function scaleHalfUp(n, e, shift) {
    var k = e + shift;
    if (k >= 0) return n * B10 ** big(k);
    var div = B10 ** big(-k);
    return (n + div / B2) / div;
  }

  // Spec 17.3 term S: 6.2% of the person's Social Security wages (whole cents, exact), up to the wage base.
  function ownSocialSecurityCents(s, PR) {
    var parts = [s.salary, -s.health, -s.healthFsa, -s.hsa, -s.dcfsa].map(exactDecimal);
    var eMin = parts.reduce(function (a, p) { return Math.min(a, p.e); }, 0);
    var sum = parts.reduce(function (a, p) { return a + p.n * B10 ** big(p.e - eMin); }, B0);
    var w0 = sum > B0 ? scaleHalfUp(sum, eMin, 2) : B0;
    var w = bmin(w0, toCentsInt(PR.ssBase));
    var rate = exactDecimal(PR.ssRate);
    return scaleHalfUp(w * rate.n, rate.e, 0);
  }

  // Spec 17.3 fill-ins <E> and <S>: digits, a point, two digits.
  function formatCents(c) {
    var r = String(c % B100);
    return String(c / B100) + '.' + (r.length < 2 ? '0' + r : r);
  }

  // Spec 17.3 checks S2 and S3, over the people on the household's returns, in spouse index order.
  function socialSecurityNotes(h, warn) {
    var PR = h.P.payroll, M = toCentsInt(PR.ssMaxTax), T = big(SS_CHECK_TOLERANCE_CENTS);
    h.spouses.forEach(function (s, i) {
      var E = s.ssEntry;
      if (E === null) return;
      var S = ownSocialSecurityCents(s, PR), tag = spouseTag(i);
      var diff = E > S ? E - S : S - E;
      if (E > B0 && E < M && diff > T) {
        warn(tag + ' Social Security withheld ($' + formatCents(E) + ') differs from the $' + formatCents(S) +
             ' figured from the salary entered; check box 4 of each W-2.');
      }
      if (E > M && M - S > T) {
        warn(tag + ' Social Security withheld ($' + formatCents(E) + ') is more than the $' + formatCents(S) +
             ' figured from the salary entered; the salary may leave out a job.');
      }
    });
  }

  // Spec 17.5 step 1: max(0, E - M) per person, 0 when blank; never pooled.
  function excessSocialSecurityCents(s, M) {
    return s.ssEntry === null ? B0 : bmax(B0, s.ssEntry - M);
  }

  // Spec 17.5 "Reporting a cent amount" (SS 14): the double nearest c / 100, via the exact decimal string.
  // SS 16: beyond the largest finite double it saturates to +/- Number.MAX_VALUE, never an infinity.
  function reportCents(c) {
    var neg = c < B0, r;
    if (c % B100 === B0) r = Number(c / B100);
    else {
      var s = String(neg ? -c : c);
      while (s.length < 3) s = '0' + s;
      r = Number((neg ? '-' : '') + s.slice(0, -2) + '.' + s.slice(-2));
    }
    return isFinite(r) ? r : (neg ? -Number.MAX_VALUE : Number.MAX_VALUE);
  }

  // Whole-dollar (or cent) number to BigInt cents, sign kept.
  function signedCents(x) { return x < 0 ? -toCentsInt(-x) : toCentsInt(x); }

  function prepare(input, warn) {
    input = input || {};
    var year = Number(input.year);
    if (!Object.prototype.hasOwnProperty.call(PARAMS, year)) throw new Error('year must be ' + SUPPORTED_YEARS_TEXT);
    // Draft spec section 3 check 0: filing status first; a one-person status drops spouses[1] before any other check.
    var status = 'joint', fsIn = input.filingStatus;
    if (fsIn !== undefined && fsIn !== null) {
      if (typeof fsIn === 'string' && Object.prototype.hasOwnProperty.call(STATUS_LAYOUT, fsIn)) status = fsIn;
      else warn('Unknown filing status "' + String(fsIn) + '"; married filing jointly used.');
    }
    // NY residents draft section 3 check 0b: the home, matched exactly; anything else is New Jersey with a warning.
    var home = DEFAULT_HOME, homeIn = input.home;
    if (homeIn !== undefined && homeIn !== null) {
      if (typeof homeIn === 'string' && Object.prototype.hasOwnProperty.call(HOME_LAYOUT, homeIn)) home = homeIn;
      else warn('Unknown home "' + String(homeIn) + '"; New Jersey used.');
    }
    var homeLayout = HOME_LAYOUT[home];
    var layout = STATUS_LAYOUT[status], onePerson = layout.dropsSpouse2;
    if (onePerson) input = Object.assign({}, input, { spouses: [(input.spouses && input.spouses[0]) || {}] });
    var P = statusParams(year, status);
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
    var dcSpouse = !onePerson && Number(dcIn.spouse) === 1 ? 1 : 0;   // draft spec section 2: one-person reads 0
    var dcfsa = num(dcIn.amount, 'Dependent care FSA');
    // spec "Validation and clamps" / R09 sec 10 line 21: clamp to the statutory exclusion limit (the plan limit, every status).
    if (dcfsa > P.fed.dcfsaLimit) {
      warn('Dependent care FSA above the ' + year + ' limit of $' + P.fed.dcfsaLimit + '; clamped to the limit.');
      dcfsa = P.fed.dcfsaLimit;
    }
    // spec "Validation and clamps": payroll HSA legal-limit clamp, run before the salary clamp.
    var hsaInfo = hsaLegalClamp(input, P, year, num, warn, onePerson);
    var spouses = [];
    for (var i = 0; i < 2; i++) {
      var s = (input.spouses && input.spouses[i]) || {};
      var tag = spouseTag(i);
      var ws = s.workState === 'NY' || s.workState === 'NJ' ? s.workState : 'none';
      var salary = num(s.salary, tag + ' salary');
      if (ws === 'none' && salary > 0) { warn(tag + ' has no work state; salary ignored.'); salary = 0; }
      // NY residents draft section 3 check 5b: a Yonkers job counts only for a New York job.
      var yonkersJob = s.workInYonkers === true;
      if (yonkersJob && ws !== 'NY') { warn(tag + ' has a Yonkers job marked but does not work in New York; ignored.'); yonkersJob = false; }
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
      // NY residents draft section 2: city and Yonkers withholding (W-2 box 19); check 1 applies to them.
      spouses[i].withheld.nyc = optNum(w.nyc, tag + ' New York City withholding');
      spouses[i].withheld.yonkers = optNum(w.yonkers, tag + ' Yonkers withholding');
      // Section 4 "Yonkers worker": a Yonkers job at a home other than Yonkers files Form Y-203.
      spouses[i].workInYonkers = yonkersJob;
      spouses[i].yonkersWorker = yonkersJob && !homeLayout.yonkersResident;
      // Spec 17.3 check S1: BigInt cents when given, null when blank. A one-person status never reaches spouses[1] here.
      spouses[i].ssEntry = cleanSocialSecurityWithheld(s.socialSecurityWithheld, tag, warn);
    }
    var ssAny = spouses.some(function (x) { return x.ssEntry !== null; });
    dcfsa = spouses[0].dcfsa + spouses[1].dcfsa;
    // spec "Validation and clamps" check 9: one household warning, numbers unchanged (draft spec section 3: one-person wording).
    if (spouses[0].healthFsa + spouses[1].healthFsa > 0 && spouses[0].hsa + spouses[1].hsa > 0) {
      warn(onePerson
        ? 'Health FSA and HSA both entered: a general-purpose health FSA normally blocks HSA contributions; only a limited-purpose FSA allows both.'
        : 'Health FSA and HSA both entered: a general-purpose health FSA normally blocks HSA contributions for both spouses; only a limited-purpose FSA allows both.');
    }
    var depsIn = input.dependents || [];
    var deps = depsIn.map(function (d, k) {
      var age = Math.floor(num(d && d.age, 'Dependent ' + (k + 1) + ' age'));
      return { age: age, student: !!(d && d.student) };
    });
    var ordDiv = num(input.ordDividends, 'Ordinary dividends');
    var qualDiv = num(input.qualDividends, 'Qualified dividends');
    if (qualDiv > ordDiv) { warn('Qualified dividends exceed ordinary dividends; clamped.'); qualDiv = ordDiv; }
    var h = {
      year: year, P: P, status: status, layout: layout, home: home, homeLayout: homeLayout, opt: opt, spouses: spouses, dcfsa: dcfsa, dcSpouse: dcSpouse, deps: deps, hsaInfo: hsaInfo,
      ssAny: ssAny,
      childcare: num(input.childcare, 'Childcare'), interest: num(input.interest, 'Interest'),
      ordDiv: ordDiv, qualDiv: qualDiv, st: num(input.stGains, 'Short-term gains'), lt: num(input.ltGains, 'Long-term gains'),
      donations: num(input.donations, 'Donations'), propertyTax: num(input.propertyTax, 'Property tax'),
      mortgage: num(input.mortgageInterest, 'Mortgage interest')
    };
    if (layout.returns.length > 1) prepareSeparate(h, input, depsIn, warn);
    // Draft spec section 3 check 16: the engine trusts the chosen status.
    if (layout.needsQualifyingPerson && deps.length === 0) {
      warn('Head of household needs a qualifying person, but no dependents are entered; computed as head of household anyway.');
    }
    localWithholdingChecks(h, warn);
    scholarshipChecks(h, input, num, warn);
    return h;
  }

  // Spec 24.2: the gift each person makes for the federal scholarship credit, as counted (SG1, SG2).
  function scholarshipChecks(h, input, num, warn) {
    var max = h.P.fed.scholarshipCreditMax;
    h.scholarshipAny = false;
    h.spouses.forEach(function (s, i) {
      var tag = spouseTag(i), gift = num(input.spouses && input.spouses[i] && input.spouses[i].scholarshipGift, tag + ' scholarship gift');
      s.scholarship = 0;
      if (!(gift > 0)) return;
      h.scholarshipAny = true;
      if (max === null) { warn(tag + ' scholarship gift is not counted: the federal scholarship credit starts in 2027.'); return; }
      if (gift > max) {
        warn(tag + ' scholarship gift above $' + withThousands(max) + '; only $' + withThousands(max) + ' counts for the federal scholarship credit.');
        gift = max;
      }
      s.scholarship = cents(gift);   // spec 24.2: exact cents
    });
  }

  // Draft spec sections 2 and 3 checks 13 to 15, Allocation, default claimants: splits household amounts over the
  // two separate returns. Each share rounds to the cent on its own [OPEN 12].
  function prepareSeparate(h, input, depsIn, warn) {
    var al = input.allocation && typeof input.allocation === 'object' ? input.allocation : {};
    function share(key) {
      var v = al[key];
      if (typeof v !== 'number' || isNaN(v)) return 0.5;    // missing or not a number (strings, true / false too)
      if (v < 0 || v > 1) {
        var to = v < 0 ? 0 : 1;
        warn('allocation.' + key + ' must be between 0 and 1; set to ' + to + '.');
        return to;
      }
      return v;
    }
    var inv = share('investmentShareA'), prop = share('propertyTaxShareA'), mort = share('mortgageShareA'), don = share('donationShareA');
    function split(x, s) { return [cents(x * s), cents(x * (1 - s))]; }
    h.alloc = {
      shares: { investmentShareA: inv, propertyTaxShareA: prop, mortgageShareA: mort, donationShareA: don },
      interest: split(h.interest, inv), ordDiv: split(h.ordDiv, inv), qualDiv: split(h.qualDiv, inv),
      st: split(h.st, inv), lt: split(h.lt, inv),
      propertyTax: split(h.propertyTax, prop), mortgage: split(h.mortgage, mort), donations: split(h.donations, don)
    };
    // Draft spec section 2 "Default claimant": higher preliminary AGI (box 1 after clamps + allocated investment income).
    var prelim = h.spouses.map(function (s, i) {
      return roundHalfUp(s.salary - s.k401 - s.health - s.healthFsa - s.hsa - s.dcfsa +
                         h.alloc.interest[i] + h.alloc.ordDiv[i] + h.alloc.st[i] + h.alloc.lt[i]);
    });
    var defaultClaimant = prelim[1] > prelim[0] ? 1 : 0;
    h.deps.forEach(function (d, k) {
      var raw = depsIn[k] && depsIn[k].claimedBy, v = zeroOrOne(raw);
      if (v !== null) { d.claimedBy = v; return; }
      d.claimedBy = defaultClaimant;
      if (raw !== undefined && raw !== null) warn('Dependent ' + (k + 1) + ' has no valid claimant; claimed by ' + spouseTag(defaultClaimant) + '.');
    });
    var under13 = [0, 0];
    h.deps.forEach(function (d) { if (d.age < h.P.fed.care.childAgeLimit) under13[d.claimedBy]++; });
    var ccs = zeroOrOne(al.childcareSpouse);
    h.childcareSpouse = ccs !== null ? ccs : (under13[0] !== under13[1] ? (under13[1] > under13[0] ? 1 : 0) : h.dcSpouse);
    if (h.deps.length > 0 || h.childcare > 0) {
      // NY residents draft section 3: an NJ-1040NR has no New Jersey child tax credit, so that clause is for a NJ home only.
      warn(h.homeLayout.njResident
        ? 'Filing separately while living together: no earned income credit, no child and dependent care credit, and no New Jersey child tax credit.'
        : 'Filing separately while living together: no earned income credit and no child and dependent care credit.');
    }
  }

  // NY residents draft section 3 checks 17 to 19 (last): withholding for a tax nobody on the return owes is refunded
  // in full; numbers unchanged.
  function localWithholdingChecks(h, warn) {
    var sp = h.spouses, H = h.homeLayout;
    function above0(key) { return function (i) { return sp[i].withheld[key] !== null && sp[i].withheld[key] > 0; }; }
    if (!H.nycResident && h.layout.returns.some(function (people) { return people.some(above0('nyc')); })) {
      warn('New York City tax withheld, but the household does not live in New York City; it is all refunded.');
    }
    if (h.layout.returns.some(function (people) {
      var owes = H.yonkersResident || people.some(function (i) { return sp[i].yonkersWorker; });
      return !owes && people.some(above0('yonkers'));
    })) warn('Yonkers tax withheld, but nobody on this return owes Yonkers tax; it is all refunded.');
    if (!H.njResident && h.layout.returns.some(function (people) {
      return !people.some(function (i) { return sp[i].workState === 'NJ'; }) && people.some(above0('nj'));
    })) warn('New Jersey tax withheld, but nobody on this return works in New Jersey; it is all refunded.');
  }

  // ---------------------------------------------------------------------------
  // ONE RETURN: the people on it and its amounts (draft spec sections 1, 4, 5)
  // ---------------------------------------------------------------------------
  function payrollFor(s, PR, F) {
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
  }

  // h = prepared household, people = spouse indexes on this return (joint [0, 1], one-person [0], separate [i]).
  function buildReturn(h, people, warn) {
    var P = h.P, F = P.fed, sp = h.spouses, me = people[0];
    var separate = h.layout.returns.length > 1;
    var R = { people: people, sp: people.map(function (i) { return sp[i]; }), P: P, opt: h.opt, tag: spouseTag(me), separate: separate };
    function amount(key) { return separate ? h.alloc[key][me] : h[key]; }
    R.interest = amount('interest'); R.ordDiv = amount('ordDiv'); R.qualDiv = amount('qualDiv');
    R.st = amount('st'); R.lt = amount('lt'); R.donationsIn = amount('donations');
    R.propertyTax = amount('propertyTax'); R.mortgage = amount('mortgage');
    R.njPropertyTax = h.propertyTax * P.nj.propertyTaxFraction;     // draft spec section 9 line 40a: shares ignored
    R.deps = separate ? h.deps.filter(function (d) { return d.claimedBy === me; }) : h.deps;
    R.holdsChildcare = separate ? h.childcareSpouse === me : true;
    R.dcfsa = R.sp.reduce(function (a, s) { return a + s.dcfsa; }, 0);
    R.scholarshipGifts = roundHalfUp(R.sp.reduce(function (a, s) { return a + s.scholarship; }, 0));   // spec 24.3 G_r

    // ---- Form 2441 Part III: dependent care benefits (R09 sec 10; draft spec section 6) ----
    function under13(d) { return d.age < F.care.childAgeLimit; }
    R.careKids = R.deps.filter(under13).length;
    var householdCareKids = h.deps.filter(under13).length;
    var earnedBox1 = sp.map(function (s) { return roundHalfUp(s.box1); });
    // Expenses count only for a qualifying person on the return holding the childcare costs.
    R.qualifiedCare = R.holdsChildcare && R.careKids > 0 ? roundHalfUp(h.childcare) : 0;
    var householdQualifiedCare = householdCareKids > 0 ? roundHalfUp(h.childcare) : 0;
    var p3 = null, taxableBenefits = 0;
    if (R.dcfsa > 0) {
      p3 = {};
      p3[12] = roundHalfUp(R.dcfsa);     // W-2 box 10 (clamped to the limit, so nothing is in box 1)
      p3[13] = 0;                        // grace-period carryover: no input (R09 sec 10 line 13)
      // spec "Validation and clamps" check 11 (household level): FSA above qualified expenses is forfeited.
      p3[14] = max0(p3[12] + p3[13] - householdQualifiedCare);
      if (p3[14] > 0) warn('Dependent care FSA above your childcare costs is treated as forfeited');
      p3[15] = p3[12] + p3[13] - p3[14];
      p3[16] = R.qualifiedCare;
      p3[17] = Math.min(p3[15], p3[16]);
      p3[18] = earnedBox1[me];
      p3[19] = F.form2441Line19 === 'spouse' ? earnedBox1[people[1]]
             : F.form2441Line19 === 'otherSpouse' ? earnedBox1[1 - me] : p3[18];
      p3[20] = max0(Math.min(p3[17], p3[18], p3[19]));
      p3[21] = F.dcfsaExclusion;
      p3[22] = 0;                        // no sole proprietorship / partnership benefits
      p3[23] = p3[15] - p3[22];
      p3[24] = 0;                        // deductible benefits: min(20, 21, 22) = 0 for W-2 employees
      p3[25] = Math.min(p3[20], p3[21]); // excluded benefits (line 22 "No")
      p3[26] = max0(p3[23] - p3[25]);    // taxable benefits -> Form 1040 line 1e
      taxableBenefits = p3[26];
      if (taxableBenefits > 0) warn('Part of the dependent care FSA ($' + taxableBenefits + ') is not excludable and is added to wages (Form 2441 line 26).');
      if (householdCareKids === 0) warn('Dependent care FSA entered but no dependent under 13.');
      if (separate) {                    // draft spec section 6 "Warnings (separate)"
        if (p3[15] > p3[21]) {
          warn('Dependent care FSA above $' + withThousands(p3[21]) + ' is taxable when filing separately; the excess is added to ' + R.tag + '\'s wages.');
        }
        if (R.careKids === 0) warn(R.tag + ' claims no child under 13, so the dependent care FSA is taxable on ' + R.tag + '\'s separate return.');
      }
    }
    R.p3 = p3;
    people.forEach(function (i) {
      sp[i].taxableBenefits = i === h.dcSpouse ? taxableBenefits : 0;
      sp[i].fedWagesRaw = sp[i].box1 + sp[i].taxableBenefits;
    });
    // Each person's share of Form 1040 line 1z (Form 2441 lines 4 and 5, IT-216 lines 6 and 7), in people order.
    R.ownWages = people.map(function (i) { return roundHalfUp(sp[i].fedWagesRaw); });

    // spec "General rounding rules": each wage form line rounds the raw (cents) sum of its amounts once.
    function rawSumOf(field, pred) {
      return R.sp.reduce(function (acc, s) { return pred(s) ? acc + s[field] : acc; }, 0);
    }
    function isNY(s) { return s.workState === 'NY'; }
    function anyone() { return true; }
    R.line1a = roundHalfUp(rawSumOf('box1', anyone));
    R.line1z = roundHalfUp(rawSumOf('box1', anyone) + taxableBenefits);   // Form 1040 line 1z
    R.nyColumnWages = roundHalfUp(rawSumOf('fedWagesRaw', isNY));          // IT-203 line 1 NY column
    R.njWagesTotal = roundHalfUp(rawSumOf('njWages', anyone));             // NJ-1040 line 15
    R.njWagesOfNyWorkers = roundHalfUp(rawSumOf('njWages', isNY));         // NJ-COJ line 1 cap
    R.payroll = people.map(function (i) { return h.payroll[i]; });
    R.stateContribs = cents(R.payroll.reduce(function (a, p) { return a + p.stateContribs; }, 0));
    // A return has a NY return exactly when one of its people has workState "NY", whatever the pay (draft spec section 1 table).
    R.anyNY = R.sp.some(isNY);
    // NY residents draft sections 1, 4, 5: which returns this return has, and the new wage measures.
    var H = h.homeLayout;
    function isNJ(s) { return s.workState === 'NJ'; }
    function isYonkersWorker(s) { return s.yonkersWorker; }
    R.home = H;
    R.hasNyReturn = H.nyResident || R.anyNY;                               // IT-201 always, else IT-203 (today)
    R.hasNjNonresident = !H.njResident && R.sp.some(isNJ);                // NJ-1040NR
    R.fedWagesOfNjWorkers = roundHalfUp(rawSumOf('fedWagesRaw', isNJ));    // IT-112-R line 22 column B
    R.njWagesOfNjWorkers = roundHalfUp(rawSumOf('njWages', isNJ));         // NJ-1040NR line 15 column B
    R.yonkersWorkers = people.filter(function (i) { return sp[i].yonkersWorker; })
      .map(function (i) { return { index: i, fedWagesRaw: sp[i].fedWagesRaw }; });
    R.fedWagesOfYonkersWorkers = roundHalfUp(rawSumOf('fedWagesRaw', isYonkersWorker));   // NJ-COJ W_Y
    R.njWagesOfYonkersWorkers = roundHalfUp(rawSumOf('njWages', isYonkersWorker));

    // ---- Federal income (Form 1040 lines 1-11) ----
    R.line2b = roundHalfUp(R.interest); R.line3a = roundHalfUp(R.qualDiv); R.line3b = roundHalfUp(R.ordDiv);
    R.schD7 = roundHalfUp(R.st); R.schD15 = roundHalfUp(R.lt); R.schD16 = R.schD7 + R.schD15;
    R.line7 = R.schD16;
    R.agi = R.line1z + R.line2b + R.line3b + R.line7;
    // spec "General rounding rules": totals round the raw sum once.
    R.investmentIncome = roundHalfUp(R.interest + R.ordDiv + R.st + R.lt);
    R.njLine19 = roundHalfUp(R.st + R.lt);

    // Donation clamp: 60% of this return's AGI (SPEC validation; R05 F1; draft spec section 3 check 12).
    var donationLimit = roundHalfUp(F.charityPctLimit * R.agi);
    var donations = roundHalfUp(R.donationsIn);
    if (donations > donationLimit) {
      warn((separate ? R.tag + ' donations' : 'Donations') + ' above 60% of federal AGI; clamped to $' + donationLimit + ' (carryovers not modelled).');
      donations = donationLimit;
    }
    R.donations = donations;
    // Schedule A gifts (independent of state taxes): R05 F1, F3.
    var giftWs = { 4: donations, 5: R.agi, 6: R.agi * F.charityFloorRate };
    giftWs[7] = roundHalfUp(max0(giftWs[4] - giftWs[6]));
    R.giftWs = giftWs; R.fedGifts = giftWs[7];
    R.nonItemizerCharity = Math.min(donations, F.nonItemizerCharityMax); // R05 F2

    // ---- EIC (R09 sec 1; R07 sec 5 investment income). Qualifying child (R09 sec 1c, IRC 152(c)(3)):
    // under 19, or under 24 and a full-time student. Spouses assumed 25-64 (spec "Scope and what is not covered"),
    // so the no-child credit applies. Not allowed on a separate return (R14 S27 32(d)). ----
    R.eicKidsAll = R.deps.filter(function (d) { return d.age < EIC_CHILD_AGE_LIMIT || (d.student && d.age < EIC_STUDENT_AGE_LIMIT); }).length;
    R.eicKids = Math.min(3, R.eicKidsAll);
    R.eicInvest = R.line2b + R.line3b + max0(R.line7);
    R.fedEic = 0; R.eicWs = null;
    if (F.eicAllowed && R.eicInvest <= F.eic.investmentLimit && R.line1z > 0) {
      R.eicWs = eicWorksheetA(R.line1z, R.agi, R.eicKids, F.eic);
      R.fedEic = R.eicWs[6];
    }
    R.ctcKids = R.deps.filter(function (d) { return d.age < F.ctcAgeLimit; }).length;
    R.odcDeps = R.deps.length - R.ctcKids;

    // ---- Withholding of the people on the return (spec "Withholding and balances"; draft spec section 10) ----
    function rawWithheld(key) {
      if (R.sp.every(function (s) { return s.withheld[key] === null; })) return null;
      return R.sp.reduce(function (a, s) { return a + (s.withheld[key] || 0); }, 0);
    }
    function rounded(x) { return x === null ? null : roundHalfUp(x); }
    R.rawNy = rawWithheld('ny'); R.rawNj = rawWithheld('nj');
    R.rawNyc = rawWithheld('nyc'); R.rawYonkers = rawWithheld('yonkers');
    // Local amounts enter the result detail only where they can be non-zero, so a NJ home keeps today's detail.
    R.localApplies = H.nyResident || R.yonkersWorkers.length > 0 || R.rawNyc !== null || R.rawYonkers !== null;
    R.whFed = rounded(rawWithheld('fed')); R.whNy = rounded(R.rawNy); R.whNj = rounded(R.rawNj);
    return R;
  }

  // Schedule A line 5a: one total of this return's state income tax paid (raw cents) + its people's state payroll
  // contributions, rounded once (spec "Withholding and balances"). Blank withholding is replaced by the computed tax.
  // NY residents draft section 6: New York City and Yonkers taxes are local income taxes on the same line, with the
  // same blank-withholding rule; t = { ny, nyc, yonkers, nj } computed taxes of this return.
  // Research 27 rule L1: the four tax-paid values of one return (New York State, New Jersey, New York City, Yonkers).
  function taxPaidParts(R, t) {
    return [R.rawNy === null ? max0(t.ny) : R.rawNy, R.rawNj === null ? max0(t.nj) : R.rawNj,
            R.rawNyc === null ? max0(t.nyc) : R.rawNyc, R.rawYonkers === null ? max0(t.yonkers) : R.rawYonkers];
  }
  function statePaid(R, t) {
    var parts = taxPaidParts(R, t), nyP = parts[0], njP = parts[1], nycP = parts[2], ykP = parts[3];
    var out = { ny: nyP, nj: njP, line5a: roundHalfUp(nyP + njP + nycP + ykP + R.stateContribs) };
    if (R.localApplies) { out.nyc = nycP; out.yonkers = ykP; }
    return out;
  }

  // ------------------------------------------------------------------ NY (IT-203 for one return)
  // mode: 'auto' = larger of standard and itemized; 'standard' / 'itemize' = the separate pair rule (draft spec section 8).
  function nyReturn(R, line5a, mode) {
    var N = R.P.ny, d = { applicable: R.anyNY };
    if (!R.anyNY) return { d: d, tax: 0 };
    var L = {}, agi = R.agi;
    L['31F'] = agi; L['31NY'] = R.nyColumnWages;
    var skip = L['31F'] <= 0 || L['31NY'] <= 0;
    var nyGifts = R.donations;
    if (N.giftsFollowFederalFloorOption && R.opt.ny2026CharityUsesFederalFloor) nyGifts = R.fedGifts; // R08 Part 2 item 3b
    // IT-196 line 5 = federal Schedule A line 5a, before the federal cap (R09 sec 7).
    var it196 = nyItemized({ fagi: agi, nyagi: agi, incomeTaxes: line5a, realEstate: roundHalfUp(R.propertyTax),
                             mortgage: roundHalfUp(R.mortgage), gifts: nyGifts }, N);
    d.it196 = it196;
    if (skip) {
      L[38] = L[39] = L[40] = L[41] = L[42] = L[43] = L[44] = 0; L[45] = 0; L[46] = 0;
      L[32] = L[33] = L[35] = L[37] = 0;
      if (mode === 'itemize') d.itemizes = true;      // the separate pair choice holds on a return with no NY income too
    } else {
      L[32] = L['31F'];
      if (mode === 'standard') { L[33] = N.stdDeduction; d.itemizes = false; }
      else if (mode === 'itemize') { L[33] = it196.deduction; d.itemizes = true; }
      else { L[33] = Math.max(N.stdDeduction, it196.deduction); d.itemizes = it196.deduction > N.stdDeduction; }
      L[34] = max0(L[32] - L[33]);
      L[35] = R.deps.length * N.dependentExemption;
      L[37] = max0(L[34] - L[35]);
      var t = nyLine38(L[37], L[32], N); d.line38Method = t.method; d.worksheet = t.lines;
      L[38] = t.tax;
      // R09 sec 3; R16 sec 4: status table, income and household size set by the caller (nyHousehold).
      L[39] = nyHouseholdCredit(R.nyHousehold.income, R.nyHousehold.size, N);
      L[40] = max0(L[38] - L[39]);
      // IT-216 (R09 sec 2: 2025; R08 1c: none for nonresidents in 2026, N.care.standalone; R16 S6: not on a separate return)
      var care = it216Credit(R, agi, L[32], N);
      d.it216 = care;
      L[41] = care[14];
      L[42] = max0(L[40] - L[41]);
      // IT-215 for a full-year nonresident (R09 sec 3): line 12 = 30% x federal EIC (whole dollars);
      // Worksheet B line 5 = IT-203 line 38 (no resident / accumulation credits); line 14 = household
      // credit; line 16 = line 12 - min(line 13, line 14), floored at 0 (R09 UNVERIFIED 7).
      var t215 = { 10: R.fedEic, 11: N.eicRate };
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
    return { d: d, tax: L[46], L: L };
  }

  // ------------------------------------------------------------------ NJ (NJ-1040 and NJ-COJ for one return)
  // yk = the return's Yonkers earnings tax (section 8E.2) or null.
  function njReturn(R, ny, fedCareAllowed, yk) {
    var J = R.P.nj, L = {}, d = {};
    L[6] = J.personalExemption * (J.spouseExemption ? 2 : 1);      // R04 sec 3; R15 sec 4: no spouse exemption off joint
    L[10] = R.deps.length * J.dependentExemption;                  // lines 10 + 11 (both $1,500)
    var college = R.deps.filter(function (x) { return x.student && x.age < J.collegeAgeLimit; }).length;
    L[12] = college * J.collegeExemption;
    L[13] = L[6] + L[10] + L[12];
    L[15] = R.njWagesTotal;                                        // one total, rounded once
    L['16a'] = R.line2b; L[17] = R.line3b; L[19] = R.njLine19;       // R07 sec 7; spec "General rounding rules"
    L[27] = L[15] + L['16a'] + L[17] + L[19];
    L[29] = L[27];
    L[30] = L[13]; L[38] = L[30];
    L[39] = max0(L[29] - L[38]);
    // COJ line 1 (spec "General rounding rules"): NY-column wages, capped at the NJ wages of the NY workers.
    var cojs = [], line1 = 0;
    if (R.anyNY && ny.L && ny.L['31NY'] > 0) {
      line1 = Math.min(ny.L['31NY'], R.njWagesOfNyWorkers);
      if (yk && yk.tax > 0) cojs = njCojWithYonkers(R, ny, line1, yk.tax);
      else cojs.push({ line1: line1, box9a: ny.tax, incomeTaxedThere: ny.L['31NY'] });
    }
    d.cojInputs = cojs;
    var pc = njPropertyAndCoj({ line29: L[29], line39: L[39], propertyTax: R.njPropertyTax, cojs: cojs }, J);
    d.propertyAndCoj = pc;
    L[41] = pc.line41; L[42] = pc.line42; L[43] = pc.line43; L[44] = pc.line44;
    L[45] = L[43] - L[44];
    L[50] = max0(L[45]);
    L[54] = L[50];
    L[56] = pc.line56;
    // spec "New Jersey resident rules": 40% of the federal EIC. The flat no-child amount is only for filers who
    // fail the federal age test, which spouses aged 25 to 64 never do.
    L[58] = roundHalfUp(J.eitcRate * R.fedEic);
    var careTier = tierLookup(L[42], J.careTiers, 'pct');
    L[64] = roundHalfUp(careTier * fedCareAllowed);
    var njKids = R.deps.filter(function (x) { return x.age <= J.ctcMaxAge; }).length;
    L[65] = J.ctcAllowed ? njKids * tierLookup(L[42], J.ctcTiers, 'amt') : 0;   // R15 sec 7: none on a separate return
    d.lines = L; d.cojLine1 = Math.min(line1, L[29]);
    var total = L[54] - L[56] - L[58] - L[64] - L[65];
    return { d: d, L: L, total: total };
  }

  // NY residents draft section 9A (R19 S25, S26, B3): Schedule NJ-COJ when the return owes Yonkers earnings tax Y.
  // Schedule 1: income taxed by New York and Yonkers; Schedule 2: the rest of line 1, taxed by New York only. Each
  // jurisdiction's tax is prorated once by GIT-3W p.7; box 9a is final (incomeTaxedThere 0 skips today's proration).
  // Yonkers-taxed income is measured before the Y-203 exclusion [OPEN 11].
  function njCojWithYonkers(R, ny, line1, Y) {
    var W = ny.L['31NY'], T = ny.tax, wy = R.fedWagesOfYonkersWorkers;
    var l1y = Math.min(wy, R.njWagesOfYonkersWorkers);
    var ty = W > 0 ? roundHalfUp(T * l1y / W) : 0;
    var out = [{ jurisdictions: 'New York State and Yonkers', line1: l1y,
                 box9a: ty + (wy > 0 ? roundHalfUp(Y * l1y / wy) : 0), incomeTaxedThere: 0 }];
    if (line1 - l1y > 0) {
      out.push({ jurisdictions: 'New York State', line1: line1 - l1y,
                 box9a: W > 0 ? roundHalfUp(T * (line1 - l1y) / W) : 0, incomeTaxedThere: 0 });
    }
    return out;
  }

  // ------------------------------------------------------------------ NJ-1040NR (NY home; draft section 9B)
  // Column A as the resident NJ-1040 lines 15 to 29 for the people on the return; column B the New Jersey wages of
  // its New Jersey workers (R20 S1 lines 15 to 49, sections 2 to 4). Status: the federal status [OPEN 1].
  function njNonresidentReturn(R) {
    var J = R.P.nj, L = {}, d = {};
    L[6] = J.personalExemption * (J.spouseExemption ? 2 : 1);      // R20 section 3, S5 54A:3-1 (resident amounts)
    L[10] = R.deps.length * J.dependentExemption;
    var college = R.deps.filter(function (x) { return x.student && x.age < J.collegeAgeLimit; }).length;
    L[12] = college * J.collegeExemption;
    L[13] = L[6] + L[10] + L[12];
    L['15A'] = R.njWagesTotal; L['16A'] = R.line2b; L['17A'] = R.line3b; L['19A'] = R.njLine19;
    L['29A'] = L['15A'] + L['16A'] + L['17A'] + L['19A'];
    L['15B'] = R.njWagesOfNjWorkers;                               // R20 S1 line 15; lines 16, 17, 19 column B are 0
    L['29B'] = L['15B'];
    L[30] = L[13]; L[38] = L[30];
    // R20 section 1, S5 54A:2-4: line 29 column A at or below the resident no-tax threshold means no tax.
    if (L['29A'] <= J.noTaxGrossThreshold) { L[39] = 0; L[40] = 0; }
    else { L[39] = max0(L['29A'] - L[38]); L[40] = njTax(L[39], J); }   // R20 section 4 [OPEN 20]
    L[41] = L['29A'] > 0 ? roundHalfUp(L['29B'] / L['29A'], J.nrIncomePctDecimals) : 0;
    L[42] = L['29A'] <= J.noTaxGrossThreshold ? 0 : roundHalfUp(L[40] * L[41]);
    L[47] = L[42]; L[49] = L[47];                                   // R20 section 5: no credits on this return
    d.lines = L;
    return { d: d, L: L, total: L[49] };
  }

  // NY residents draft section 8C (R18 S12, S13): IT-112-R for New Jersey. it201 = IT-201 lines through 40.
  function it112r(R, it201, nr, N) {
    var c = {};
    c['22A'] = it201[33];
    c['22B'] = R.fedWagesOfNjWorkers;                              // [OPEN 12]: federal wages, interest never counts
    // Line 24 leaves out New Jersey tax on New Jersey wages New York does not tax (IT-112-R-I 2025 p.2) [OPEN 26].
    c.njTax = max0(nr.total);
    c[24] = nr.L['29B'] > 0 ? roundHalfUp(c.njTax * Math.min(1, c['22B'] / nr.L['29B'])) : c.njTax;
    c[25] = it201[39] - it201[40];
    c[26] = c['22A'] > 0 ? roundHalfUp(c['22B'] / c['22A'], N.it112rDecimals) : 0;   // [OPEN 13]; not capped at 1
    c[27] = roundHalfUp(c[25] * c[26]);
    c[28] = Math.min(c[24], c[27]); c[30] = c[28];
    c[31] = it201[39]; c[32] = it201[40]; c[33] = c[31] - c[32];
    c[34] = Math.min(c[30], c[33]);
    return c;
  }

  // ------------------------------------------------------------------ IT-201 (NY home; draft sections 8B to 8E)
  // One resident return with its IT-112-R, refundable credits, city lines and Yonkers taxes. nr = the return's
  // NJ-1040NR or null. mode as nyReturn. Lines 2 to 18 are not built (nothing reads them).
  function nyResidentReturn(R, line5a, mode, nr) {
    var N = R.P.ny, H = R.home, L = {}, d = {}, agi = R.agi;
    L[1] = R.line1z; L[19] = agi; L[33] = L[19];                    // lines 20 to 32 are 0 in scope [OPEN 2]
    var nyGifts = R.donations;
    if (N.giftsFollowFederalFloorOption && R.opt.ny2026CharityUsesFederalFloor) nyGifts = R.fedGifts; // R08 Part 2 item 3b
    var it196 = nyItemized({ fagi: agi, nyagi: L[33], incomeTaxes: line5a, realEstate: roundHalfUp(R.propertyTax),
                             mortgage: roundHalfUp(R.mortgage), gifts: nyGifts }, N);
    d.it196 = it196;
    if (mode === 'standard') { L[34] = N.stdDeduction; d.itemizes = false; }
    else if (mode === 'itemize') { L[34] = it196.deduction; d.itemizes = true; }
    else { L[34] = Math.max(N.stdDeduction, it196.deduction); d.itemizes = it196.deduction > N.stdDeduction; }
    L[35] = max0(L[33] - L[34]);
    L[36] = R.deps.length * N.dependentExemption;
    L[37] = max0(L[35] - L[36]); L[38] = L[37];
    var t = nyLine38(L[38], L[33], N); d.line39Method = t.method; d.worksheet = t.lines;
    L[39] = t.tax;
    L[40] = Math.min(nyHouseholdCredit(R.nyHousehold.income, R.nyHousehold.size, N), L[39]);
    var cr = nr ? it112r(R, L, nr, N) : null;
    d.it112r = cr;
    L[41] = cr ? cr[34] : 0;
    L[42] = 0; L[43] = L[40] + L[41] + L[42];
    L[44] = max0(L[39] - L[43]); L[45] = 0; L[46] = L[44] + L[45];
    var escc = esccCredit(R.deps, agi, N); d.it213 = escc;
    L[63] = escc[9];
    var care = nyResidentCare(R, agi, L[33], N); d.care = care;
    L['64state'] = care.line14;
    var t215 = it215Resident(R.fedEic, L[39], cr ? cr[30] : 0, L[40], N); d.it215 = t215;
    L[65] = t215[16];
    var nyTax = L[46] - L[63] - L['64state'] - L[65];
    // City lines (section 8D), Yonkers surcharge (8E.1), then Y-203 and its cap (8E.2), as the step 4 order says.
    var nyc = H.nycResident ? nycReturn(R, L, care.line14, R.P.nyc) : null;
    var Y = R.P.yonkers;
    L[55] = H.yonkersResident ? yonkersSurchargeOf(L[46], L[63], L['64state'], L[65], Y) : 0;
    var yk = R.yonkersWorkers.length ? yonkersEarnings(R.yonkersWorkers, yonkersSurchargeOf(L[46], L[63], L['64state'], L[65], Y), Y) : null;
    L[56] = yk ? yk.tax : 0;
    L[54] = nyc ? nyc.L[54] : 0;
    L[58] = L[54] + L[55] + L[56];
    L[61] = L[46] + L[58]; L[62] = L[61];
    d.lines = L; d.nyc = nyc; d.yonkers = yk;
    return { d: d, L: L, tax: nyTax, nycTax: nyc ? nyc.tax : 0, surcharge: L[55], yk: yk,
             yonkersTax: L[55] + L[56], resident: true };
  }

  // NY residents draft section 8E.3 [OPEN 10]: the surcharge a NJ-home return would owe as Yonkers residents, built
  // from its IT-203 resident-basis lines (line 41 = 0). Caps the Y-203 tax of a NJ home.
  function yonkersResidentBasisCap(R, ny) {
    var N = R.P.ny, L = ny.L || {};
    if (!(L[38] > 0)) return { 46: 0, cap: 0 };
    var b = { 33: R.agi, 39: L[38] };
    b[40] = Math.min(L[39], L[38]); b[41] = 0;
    b[46] = max0(b[39] - b[40] - b[41]);
    b[63] = esccCredit(R.deps, R.agi, N)[9];
    b[64] = N.care.standalone ? nyCare2026(R, b[33], N).credit : ny.d.it216[14];
    b[65] = ny.d.it215[16];
    b.cap = yonkersSurchargeOf(b[46], b[63], b[64], b[65], R.P.yonkers);
    return b;
  }

  // ------------------------------------------------------------------ Federal (Form 1040 for one return)
  // mode: 'auto' = itemize only when strictly larger; 'standard' / 'itemize' = the separate pair rule (draft spec section 6).
  function fedReturn(R, paid, mode) {
    var F = R.P.fed, d = {}, A = {}, agi = R.agi;
    // Schedule A
    A['5a'] = paid.line5a; A['5b'] = roundHalfUp(R.propertyTax); A['5d'] = A['5a'] + A['5b'];
    A['5e'] = saltLimit(A['5d'], agi, F); A[7] = A['5e'];
    A[10] = roundHalfUp(R.mortgage);
    A.gifts = R.fedGifts; A.giftWorksheet = R.giftWs;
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
    // Both itemize: each return's standard deduction is 0 (R14 S29 63(c)(6)).
    var stdSide = mode === 'itemize' ? 0 : F.stdDeduction + R.nonItemizerCharity;
    var itemizes = mode === 'auto' ? itemized > stdSide : mode === 'itemize';
    var deduction = itemizes ? itemized : stdSide;
    var ti = max0(agi - deduction);
    d.scheduleA = A; d.itemizes = itemizes; d.stdSide = stdSide; d.deduction = deduction; d.ti = ti;

    // Line 16
    var useQ = R.line3a > 0 || (R.schD15 > 0 && R.schD16 > 0);
    var q = null, line16;
    if (useQ) {
      var schDLine3 = (R.schD15 > 0 && R.schD16 > 0) ? Math.min(R.schD15, R.schD16) : 0;
      q = qdcgtWorksheet(ti, R.line3a, schDLine3, F); line16 = q[25];
    } else {
      line16 = fedTax(ti, F);
    }
    d.qdcgt = q; d.line16 = line16;

    // Form 6251 (R07 sec 4). Line 2a (R09 sec 5): Schedule A line 7 (post-SALT-cap, before the 2026
    // section 68 reduction) if itemizing, else Form 1040 line 12e only; line 12f (non-itemizer
    // charity) is not added back. Line 3 (R25 rule items 3-5, spec section 6 "AMT and the itemized
    // limitation"): -R, the section 68 reduction of an itemizer, when amtRemovesItemizedLimitation.
    var AM = F.amt;
    var s68Cut = itemizes && F.amtRemovesItemizedLimitation ? max0(A.total - itemized) : 0;
    function form6251(line3) {
      var M = {};
      M['1b'] = agi - deduction;
      M['2a'] = itemizes ? A[7] : F.stdDeduction;
      if (line3) M[3] = line3;                   // shown only when nonzero, so other returns keep the same detail
      M[4] = M['1b'] + M['2a'] + line3;
      // Separate return line 4 add-back above the zero point, capped at the exemption (R14 S14, S15 line 4, S28 55(d));
      // applied to the line 4 that already includes line 3 (R25 rule item 5).
      if (AM.addBackZeroPoint !== null && M[4] > AM.addBackZeroPoint) {
        M.addBack = Math.min(AM.phaseoutRate * (M[4] - AM.addBackZeroPoint), AM.exemption);
        M[4] = roundHalfUp(M[4] + M.addBack);
      }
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
      return M;
    }
    var M = form6251(-s68Cut);
    // Spec section 6 warning: the draft form, followed literally (line 3 = 0), gives a tentative minimum tax above regular tax.
    var amtLimitationWarning = s68Cut > 0 && form6251(0)[9] > line16 ? s68Cut : null;
    d.form6251 = M;
    var amt = M[11];
    var line18 = line16 + amt;

    // Form 2441 (R08 1a); not allowed on a separate return (R14 S12, S25 21(e)).
    var C = {}, careAllowed = 0, p3 = R.p3;
    if (F.careCreditAllowed && R.careKids > 0) {
      var cap = R.careKids >= 2 ? F.care.expenseCap2 : F.care.expenseCap1;
      if (p3) {                                           // R09 sec 10 lines 27-31
        p3[27] = cap; p3[28] = p3[24] + p3[25]; p3[29] = p3[27] - p3[28];
        p3[30] = max0(R.qualifiedCare - p3[28]);
        p3[31] = p3[29] > 0 ? Math.min(p3[29], p3[30]) : 0;
        C[3] = p3[31];
      } else {
        C[3] = Math.min(R.qualifiedCare, cap);
      }
      // spec "Federal rules", Form 2441 Part II: each spouse's share of Form 1040 line 1z (box 1 plus line 26 benefits);
      // line 5 is the filer's own again on a one-person return (R14 S12).
      C[4] = R.ownWages[0];
      C[5] = F.form2441Line5 === 'spouse' ? R.ownWages[1] : R.ownWages[0];
      C[6] = Math.min(C[3], C[4], C[5]); C[7] = agi;
      C[8] = careRatePoints(agi, F.care) / 100;
      C[9] = roundHalfUp(C[6] * C[8]); C[10] = line18;
      C[11] = Math.min(C[9], C[10]); careAllowed = C[11];
    }
    d.form2441 = C; d.form2441PartIII = p3;

    // Form 8959 (R02 sec 2); line 7 also feeds Schedule 8812 line 21.
    var W = {}; W[1] = roundHalfUp(R.sp.reduce(function (a, s) { return a + s.ssWages; }, 0)); W[4] = W[1]; W[5] = F.addlMedicareThreshold;
    W[6] = max0(W[4] - W[5]); W[7] = roundHalfUp(W[6] * F.addlMedicareRate);
    W.withheld = roundHalfUp(R.payroll.reduce(function (a, p) { return a + p.addlWithheld; }, 0));
    d.form8959 = W;

    // Schedule 8812 (R01 sec 3)
    var S = {};
    S[3] = agi; S[4] = R.ctcKids; S[5] = S[4] * F.ctcPerChild; S[6] = R.odcDeps; S[7] = S[6] * F.odcPerDependent;
    S[8] = S[5] + S[7]; S[9] = F.ctcPhaseoutThreshold;
    S[10] = max0(S[3] - S[9]); if (S[10] > 0) S[10] = Math.ceil(S[10] / F.ctcPhaseoutStep) * F.ctcPhaseoutStep;
    S[11] = S[10] * F.ctcPhaseoutRate; S[12] = max0(S[8] - S[11]);
    S[13] = max0(line18 - careAllowed);
    S[14] = Math.min(S[12], S[13]);
    var actc = 0;
    S['16a'] = S[12] - S[14]; S['16b'] = S[4] * F.actcMaxPerChild;
    if (S['16a'] > 0 && S['16b'] > 0) {
      S[17] = Math.min(S['16a'], S['16b']); S['18a'] = R.line1z;
      S[19] = max0(S['18a'] - F.actcEarnedFloor); S[20] = roundHalfUp(S[19] * F.actcEarnedRate);
      if (S['16b'] < F.actcPartIIBThreshold || S[20] >= S[17]) { S[27] = Math.min(S[17], S[20]); }
      else {
        // spec "Federal rules", Schedule 8812 Part II-B: I8812 Additional Medicare Tax and RRTA Tax Worksheet. Box 6 includes the
        // Additional Medicare withheld (line 2); add Form 8959 line 7 (line 3), subtract line 22 (line 5).
        // spec "Federal rules", Schedule 8812 line 21: W-2 cent amounts per spouse; only the line 21 total is rounded to dollars.
        var amw = {};
        amw[1] = cents(R.payroll.reduce(function (a, p) { return a + p.ss; }, 0));
        amw[2] = cents(R.payroll.reduce(function (a, p) { return a + p.medicare + p.addlWithheld; }, 0));
        amw[3] = W[7]; amw[5] = cents(R.payroll.reduce(function (a, p) { return a + p.addlWithheld; }, 0));
        amw[4] = cents(amw[1] + amw[2] + amw[3]); amw[6] = cents(amw[4] - amw[5]);
        S.addlMedicareWorksheet = amw;
        S[21] = roundHalfUp(amw[6]);
        S[22] = 0; S[23] = S[21] + S[22]; S[24] = R.fedEic; S[25] = max0(S[23] - S[24]);
        S[26] = Math.max(S[20], S[25]); S[27] = Math.min(S[17], S[26]);
      }
      actc = S[27];
    }
    d.schedule8812 = S;
    var ctcUsed = S[14];

    // Form 8960 (R07 sec 3)
    var Nn = { 1: R.line2b, 2: R.line3b, '5a': R.line7 }; Nn[8] = Nn[1] + Nn[2] + Nn['5a'];
    // Line 9b (R09 sec 8): state income tax "properly deducted" = the income-tax share of the capped
    // SALT deduction (Schedule A line 7 x 5a / 5d), allocated by NII / AGI; non-itemizers 0. 2026: the
    // Lines 9 and 10 Section 68 Limitation Worksheet removes its share of this return's own section 68
    // reduction (draft spec section 6 NIIT row: the status limitation start).
    Nn['9b'] = 0;
    if (itemizes && R.opt.niitStateTaxAllocation === 'prorate' && agi > 0 && A['5d'] > 0) {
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

    // Spec 24.3 (IRB2026-48 1.25F-2(d)): after the care and child credits, against line 18 (regular tax and AMT) only.
    var scholarship = Math.min(R.scholarshipGifts, max0(line18 - careAllowed - ctcUsed));
    var line22 = max0(line18 - careAllowed - ctcUsed - scholarship);
    var total = line22 + Nn[17] + W[7] - actc - R.fedEic;
    d.line18 = line18; d.line22 = line22;
    return {
      d: d, ti: ti, line16: line16, amt: amt, careAllowed: careAllowed, ctcUsed: ctcUsed, actc: actc, scholarship: scholarship,
      niit: Nn[17], addl: W[7], addlWithheld: W.withheld, total: total, itemizes: itemizes,
      stdSide: stdSide, itemized: itemized, salt: A[7], amtLimitationWarning: amtLimitationWarning
    };
  }

  // Draft spec sections 6 and 8 pair rule: both returns standard, then both itemize; the lower sum wins, a tie is standard.
  function pairChoose(runAll, taxOf) {
    function sum(list) { return list.reduce(function (a, x) { return a + taxOf(x); }, 0); }
    var std = runAll('standard'), itm = runAll('itemize');
    return sum(itm) < sum(std) ? { results: itm, choice: 'itemize' } : { results: std, choice: 'standard' };
  }

  // ---- Values of one return (spec "Outputs"; draft spec section 11). Per-spouse keys of people not on it are 0. ----
  function returnValues(R, h, ny, nj, fed, warn) {
    var sp = h.spouses, F = R.P.fed;
    function on(i) { return R.people.indexOf(i) >= 0; }
    var v = {};
    v.fed_wages = R.line1z;
    v.fed_agi = R.agi;
    v.fed_std_deduction = fed.stdSide;
    v.fed_salt_deduction = fed.salt;
    // spec "Outputs" (fed_charity_deduction): the donation amount actually deducted.
    v.fed_charity_deduction = fed.itemizes ? R.fedGifts : R.nonItemizerCharity;
    v.fed_itemized_total = fed.itemized;
    v.fed_itemizes = fed.itemizes;
    v.fed_taxable_income = fed.ti;
    v.fed_regular_tax = fed.line16;
    v.fed_amt = fed.amt;
    v.fed_care_credit = fed.careAllowed;
    v.fed_ctc_nonrefundable = fed.ctcUsed;
    if (h.scholarshipAny) v.fed_scholarship_credit = fed.scholarship;   // spec 24.4: only when someone gave an entry
    v.fed_actc = fed.actc;
    v.fed_eitc = R.fedEic;
    v.fed_niit = fed.niit;
    v.fed_addl_medicare = fed.addl;
    v.fed_addl_medicare_withheld = fed.addlWithheld;
    v.fed_total_tax = fed.total;
    v.fed_withheld = R.whFed === null ? max0(fed.total - fed.addlWithheld) : R.whFed;
    v.fed_balance = v.fed_total_tax - v.fed_withheld - v.fed_addl_medicare_withheld;
    // Spec 17.5, 17.6: Schedule 3 line 11, only when some person on the household's returns has a given entry.
    if (h.ssAny) {
      var ssMax = toCentsInt(R.P.payroll.ssMaxTax);
      var ssA = on(0) ? excessSocialSecurityCents(sp[0], ssMax) : B0, ssB = on(1) ? excessSocialSecurityCents(sp[1], ssMax) : B0;
      var ssCredit = ssA + ssB;
      var ssBalance = signedCents(v.fed_total_tax) - signedCents(v.fed_withheld) - signedCents(v.fed_addl_medicare_withheld) - ssCredit;
      R.ssCents = { credit: ssCredit, a: ssA, b: ssB, balance: ssBalance };
      delete v.fed_balance;                      // key order: the three keys sit before fed_balance
      v.fed_excess_ss_credit = reportCents(ssCredit);
      v.fed_excess_ss_credit_a = reportCents(ssA);
      v.fed_excess_ss_credit_b = reportCents(ssB);
      v.fed_balance = reportCents(ssBalance);
    }

    var sfx = ['_a', '_b'], ptotal = 0;
    h.payroll.forEach(function (p, i) {
      var items = { ss: p.ss, medicare: p.medicare, ny_sdi: p.ny_sdi, ny_pfl: p.ny_pfl,
                    nj_ui: cents(p.nj_ui + p.nj_wf), nj_tdi: p.nj_tdi, nj_fli: p.nj_fli };
      Object.keys(items).forEach(function (k) { var r = on(i) ? roundHalfUp(items[k]) : 0; v[k + sfx[i]] = r; ptotal += r; });
    });
    v.payroll_total = ptotal;

    var NL = ny.L || {};
    if (ny.resident) {                                              // NY residents draft section 11: IT-201 lines
      v.ny_federal_agi = NL[19];
      v.ny_source_income = NL[33];
      v.ny_deduction = NL[34];
      v.ny_itemizes = !!ny.d.itemizes;
      v.ny_exemptions = NL[36];
      v.ny_taxable_income = NL[38];
      v.ny_tax_before_credits = NL[39];
      v.ny_credits = NL[39] - NL[44];
      v.ny_base_tax = NL[46];
      v.ny_income_pct = null;
      v.ny_tax = ny.tax;
      v.ny_withheld = R.whNy === null ? max0(v.ny_tax) : R.whNy;
      v.ny_balance = v.ny_tax - v.ny_withheld;
    } else if (R.anyNY) {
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
      v.ny_withheld = R.whNy === null ? max0(v.ny_tax) : R.whNy;
      v.ny_balance = v.ny_tax - v.ny_withheld;
    } else {
      ['ny_federal_agi', 'ny_source_income', 'ny_deduction', 'ny_exemptions', 'ny_taxable_income', 'ny_tax_before_credits',
       'ny_credits', 'ny_base_tax', 'ny_income_pct', 'ny_tax', 'ny_withheld', 'ny_balance'].forEach(function (k) { v[k] = 0; });
      v.ny_itemizes = false;
      if (R.whNy !== null && R.whNy > 0) warn('NY withholding entered but neither spouse works in NY; NY amounts shown as 0.');
    }

    var JL = nj.L;
    if (nj.nonresident !== undefined) {                             // NY home: NJ-1040NR lines, or no New Jersey return
      var NR = nj.nonresident ? JL : {};
      v.nj_gross_income = NR['29A'] || 0;
      v.nj_exemptions = NR[30] || 0;
      v.nj_property_deduction = 0;
      v.nj_uses_property_deduction = false;
      v.nj_taxable_income = NR[39] || 0;
      v.nj_tax_before_credits = NR[40] || 0;
      v.nj_coj_credit = 0;
      v.nj_property_credit = 0;
      v.nj_ctc = 0;
      v.nj_eitc = 0;
      v.nj_care_credit = 0;
      v.nj_total_tax = nj.total;
      v.nj_withheld = R.whNj === null ? max0(nj.total) : R.whNj;
      v.nj_balance = v.nj_total_tax - v.nj_withheld;
    } else {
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
    v.nj_withheld = R.whNj === null ? max0(nj.total) : R.whNj;
    v.nj_balance = v.nj_total_tax - v.nj_withheld;
    }

    // spec "Outputs": income tagged by state; display only, each round(own raw amount). NY home: a resident's federal
    // wages from any job (NY residents draft section 11).
    sp.forEach(function (s, i) {
      var fw = on(i) ? roundHalfUp(s.fedWagesRaw) : 0;
      v['fed_wages' + sfx[i]] = fw;
      v['ny_source_wages' + sfx[i]] = on(i) && (ny.resident ? s.workState !== 'none' : s.workState === 'NY') ? fw : 0;
      v['nj_wages' + sfx[i]] = on(i) ? roundHalfUp(s.njWages) : 0;
    });
    v.investment_income = R.investmentIncome;
    v.nj_income_taxed_by_ny = nj.d.cojInputs && nj.d.cojInputs.length ? nj.d.cojLine1 : 0;
    // spec "Outputs": counted payroll HSA after both clamps; per spouse display only, total = round(raw sum).
    v.hsa_a = on(0) ? roundHalfUp(sp[0].hsa) : 0;
    v.hsa_b = on(1) ? roundHalfUp(sp[1].hsa) : 0;
    v.hsa_total = roundHalfUp(R.sp.reduce(function (a, s) { return a + s.hsa; }, 0));
    // spec "Outputs": counted health FSA after the salary clamp, mirroring the HSA keys.
    v.health_fsa_a = on(0) ? roundHalfUp(sp[0].healthFsa) : 0;
    v.health_fsa_b = on(1) ? roundHalfUp(sp[1].healthFsa) : 0;
    v.health_fsa_total = roundHalfUp(R.sp.reduce(function (a, s) { return a + s.healthFsa; }, 0));

    // NY residents draft section 11, new keys (NJ-home values: 0, null, or the withholding rule of section 10).
    var it201 = ny.resident ? NL : null, cr = ny.resident ? ny.d.it112r : null;
    v.ny_household_credit = it201 ? it201[40] : 0;
    v.ny_resident_credit = it201 ? it201[41] : 0;
    v.ny_income_taxed_by_nj = cr ? cr['22B'] : 0;
    v.ny_escc = it201 ? it201[63] : 0;
    v.ny_care_credit = it201 ? it201['64state'] : 0;
    v.ny_eitc = it201 ? it201[65] : 0;
    v.nj_nr_source_income = nj.nonresident ? JL['29B'] : 0;
    v.nj_nr_income_pct = nj.nonresident ? JL[41] : null;
    var C = ny.resident && ny.d.nyc ? ny.d.nyc.L : null;
    v.nyc_taxable_income = C ? C[47] : 0;
    v.nyc_tax_before_credits = C ? C['47a'] : 0;
    v.nyc_household_credit = C ? C[48] : 0;
    v.nyc_base_tax = C ? C[54] : 0;
    v.nyc_school_credit = C ? C[69] + C['69a'] : 0;
    v.nyc_eitc = C ? C[70] : 0;
    v.nyc_care_credit = C ? C.care : 0;
    v.nyc_elimination_credit = C ? C['70a'] : 0;
    v.nyc_tax = C ? ny.nycTax : 0;
    v.nyc_withheld = R.rawNyc === null ? max0(v.nyc_tax) : roundHalfUp(R.rawNyc);
    v.nyc_balance = v.nyc_tax - v.nyc_withheld;
    var yk = ny.yk || null;
    v.yonkers_surcharge = ny.resident ? ny.surcharge : 0;
    sp.forEach(function (s, i) { v['yonkers_wages' + sfx[i]] = on(i) && s.yonkersWorker ? roundHalfUp(s.fedWagesRaw) : 0; });
    v.yonkers_earnings_tax = yk ? yk.tax : 0;
    v.yonkers_tax = v.yonkers_surcharge + v.yonkers_earnings_tax;
    v.yonkers_withheld = R.rawYonkers === null ? max0(v.yonkers_tax) : roundHalfUp(R.rawYonkers);
    v.yonkers_balance = v.yonkers_tax - v.yonkers_withheld;
    if (yk && yk.capped) {                                          // draft section 8E.2 (R19 S23 "Limitation on tax")
      warn('Yonkers earnings tax reduced to $' + withThousands(yk.tax) + ', the most a Yonkers resident would pay.');
    }

    v.total_tax = v.fed_total_tax + v.payroll_total + v.ny_tax + v.nyc_tax + v.yonkers_tax + v.nj_total_tax;
    v.gross_income = roundHalfUp(R.sp.reduce(function (a, s) { return a + s.salary; }, 0) + R.interest + R.ordDiv + R.st + R.lt);
    v.effective_rate = v.gross_income > 0 ? r4(v.total_tax / v.gross_income) : 0;
    // Grouped per spouse so the float sum is the same when the spouses are swapped (spec "Invariants").
    var pretax = R.sp.reduce(function (a, s) { return a + (s.k401 + s.health + s.healthFsa + s.hsa); }, 0) + R.dcfsa;
    v.take_home = roundHalfUp(v.gross_income - v.total_tax - pretax);

    if (fed.amtLimitationWarning !== null) {                        // spec section 6 "AMT and the itemized limitation"
      warn('AMT left out the itemized deduction limitation of $' + withThousands(roundHalfUp(fed.amtLimitationWarning)) +
           ', as the law says; the IRS draft 2026 Form 6251 has no line for this and would give a higher tax.');
    }
    // Draft spec section 6 "Warnings (separate)": Additional Medicare owed above what the employer withheld.
    if (R.separate && fed.addl > fed.addlWithheld) {
      warn(R.tag + ' owes Additional Medicare Tax that the employer did not withhold (separate-return threshold $' +
           withThousands(F.addlMedicareThreshold) + ').');
    }
    return v;
  }

  function returnDetail(R, ny, nj, fed, paid) {
    var out = {
      wages: R.sp.map(function (s) { return { workState: s.workState, salary: s.salary, box1: s.box1, ssMedicareWages: s.ssWages, njWages: s.njWages, taxableDcfsa: s.taxableBenefits }; }),
      payroll: R.payroll,
      federal: Object.assign({ line1z: R.line1z, line2b: R.line2b, line3a: R.line3a, line3b: R.line3b, line7: R.line7, agi: R.agi,
                               donationsAllowed: R.donations, eic: { kids: R.eicKids, qualifyingChildren: R.eicKidsAll, investmentIncome: R.eicInvest, worksheetA: R.eicWs, credit: R.fedEic } }, fed.d),
      stateIncomeTaxPaid: paid
    };
    if (ny.resident) {                                              // NY residents draft section 11: detail parts
      var it201 = {};
      Object.keys(ny.d).forEach(function (k) { if (['it112r', 'nyc', 'yonkers'].indexOf(k) < 0) it201[k] = ny.d[k]; });
      out.it201 = it201; out.it112r = ny.d.it112r; out.nyc = ny.d.nyc; out.yonkers = ny.d.yonkers;
      out.nj1040nr = nj.nonresident ? nj.d : null;
    } else {
      out.ny = ny.d; out.nj = nj.d;
      if (ny.yk) out.yonkers = { residentBasis: ny.basis, y203: ny.yk };   // NJ home with a Yonkers worker only
    }
    return out;
  }

  // Draft spec section 11: household values of a separate pair.
  var NOT_SUMMED = ['gross_income', 'total_tax', 'take_home', 'effective_rate', 'donation_savings',
                    'fed_itemizes', 'ny_itemizes', 'nj_uses_property_deduction', 'ny_income_pct', 'nj_nr_income_pct'];
  function householdValues(rv, h) {
    var sp = h.spouses, v = {};
    Object.keys(rv[0]).forEach(function (k) {
      v[k] = NOT_SUMMED.indexOf(k) < 0 && typeof rv[0][k] === 'number' ? rv[0][k] + rv[1][k] : rv[0][k];
    });
    v.fed_itemizes = rv[0].fed_itemizes;
    v.ny_itemizes = rv[0].ny_itemizes || rv[1].ny_itemizes;
    v.nj_uses_property_deduction = rv[0].nj_uses_property_deduction || rv[1].nj_uses_property_deduction;
    v.ny_income_pct = null;                                         // [OPEN 16]
    v.nj_nr_income_pct = null;                                      // NY residents draft section 11
    v.total_tax = v.fed_total_tax + v.payroll_total + v.ny_tax + v.nyc_tax + v.yonkers_tax + v.nj_total_tax;
    v.gross_income = roundHalfUp(sp[0].salary + sp[1].salary + h.interest + h.ordDiv + h.st + h.lt);
    v.effective_rate = v.gross_income > 0 ? r4(v.total_tax / v.gross_income) : 0;
    var pretax = (sp[0].k401 + sp[0].health + sp[0].healthFsa + sp[0].hsa) +
                 (sp[1].k401 + sp[1].health + sp[1].healthFsa + sp[1].hsa) + h.dcfsa;
    v.take_home = roundHalfUp(v.gross_income - v.total_tax - pretax);
    return v;
  }

  // ---------------------------------------------------------------------------
  // CORE
  // ---------------------------------------------------------------------------
  function computeCore(input, iterationLimit) {
    var warnings = [];
    function warn(m) { if (warnings.indexOf(m) < 0) warnings.push(m); }
    var h = prepare(input, warn);
    var P = h.P, sp = h.spouses, N = P.ny;

    // ---- Wages (spec "Wage definitions": HSA and health FSA after both clamps) ----
    sp.forEach(function (s) {
      s.box1 = s.salary - s.k401 - s.health - s.healthFsa - s.hsa - s.dcfsa;  // R01 sec 7; R12 Table B (box 1 reduces)
      s.ssWages = s.salary - s.health - s.healthFsa - s.hsa - s.dcfsa;         // W-2 boxes 3/5 (R02 sec 2 note; R12 sec 3)
      s.njWages = s.salary - s.k401;  // R04 1a, R08 Part 2 1a-1b; R12 sec 4: HSA stays in; TB-39(R) ex. 2: health FSA stays in
    });
    // Spec 17.3 checks S2 and S3: they read the clamped wages, after every other check.
    socialSecurityNotes(h, warn);
    // ---- Payroll (R02), per person, never by status (draft spec section 7) ----
    h.payroll = sp.map(function (s) { return payrollFor(s, P.payroll, P.fed); });

    var returns = h.layout.returns.map(function (people) { return buildReturn(h, people, warn); });
    // NY household credit (R09 sec 3; R16 sec 4): a separate return uses both spouses' federal AGI and every dependent.
    var bothAgi = returns.reduce(function (a, R) { return a + R.agi; }, 0);
    returns.forEach(function (R) {
      R.nyHousehold = N.householdCreditUsesBothSpouses
        ? { income: bothAgi, size: h.deps.length + N.householdSizePlus }
        : { income: R.agi, size: R.deps.length + N.householdSizePlus };
    });

    // ---- Fixed-point iteration: federal SALT depends on state tax; NJ care credit depends on the federal
    // credit allowed; NY IT-196 line 5 depends on state tax paid. Separate: both returns in one loop. ----
    var pairRule = h.layout.pairRule, H = h.homeLayout, Y = P.yonkers;
    // At a NY home every return has an IT-201, so the separate pair rule always applies (draft section 8B).
    var nyPair = pairRule && returns.every(function (R) { return R.hasNyReturn; });
    var ny = null, nj = null, fed = null, iterations = 0;
    var careGuess = null;
    // Written where the first NY return is computed, as before filing statuses (warning order).
    // Ruling 8: not for IT-201 (NY home); the page carries that note.
    // Ruling "Next year 23": the three notes name the tax year being computed.
    var yr = String(h.year);
    if (N.provisional && !H.nyResident && returns.some(function (R) { return R.hasNyReturn; })) warn('Provisional: NY ' + yr + ' forms not yet published; NY ' + yr + ' computed from enacted law.');
    // NY residents draft section 14: the city and Yonkers provisional notes, once each, when that part is computed.
    if (P.nyc.provisional && H.nycResident) warn('New York City ' + yr + ' tax is provisional: ' + yr + ' forms not yet published.');
    if (Y.provisional && (H.yonkersResident || returns.some(function (R) { return R.yonkersWorkers.length > 0; }))) {
      warn('Yonkers ' + yr + ' tax is provisional: ' + yr + ' forms not yet published.');
    }
    // Step 2 at a NY home: the NJ-1040NR reads no other return, so it is the same in every pass.
    var nonres = returns.map(function (R) {
      if (H.njResident) return null;
      var nr = R.hasNjNonresident ? njNonresidentReturn(R) : { d: {}, L: {}, total: 0 };
      nr.nonresident = R.hasNjNonresident;
      return nr;
    });
    function taxes(i) {
      var x = ny[i];
      return { ny: x.tax, nyc: x.nycTax || 0, yonkers: x.resident ? x.yonkersTax : (x.yk ? x.yk.tax : 0), nj: nj[i].total };
    }
    var paid = null;
    var choice = { federal: null, ny: null };
    // New York part of one return for one deduction mode (section 1 steps 2 to 4). NJ home: IT-203, then Y-203 and
    // its cap for a Yonkers worker. NY home: IT-201 with IT-112-R, city lines and Yonkers taxes.
    function nyPart(R, i, mode) {
      if (H.nyResident) return nyResidentReturn(R, paid[i].line5a, mode, nonres[i].nonresident ? nonres[i] : null);
      var x = nyReturn(R, paid[i].line5a, mode);
      if (R.yonkersWorkers.length) {
        x.basis = yonkersResidentBasisCap(R, x);
        x.yk = yonkersEarnings(R.yonkersWorkers, x.basis.cap, Y);
      }
      return x;
    }
    // Pair comparison: a NJ home compares IT-203 tax (today); a NY home state, city and Yonkers tax (section 8B).
    function nyPairTax(x) { return x.resident ? x.tax + x.nycTax + x.yonkersTax : x.tax; }
    // Research 27 rule L3, one pass: reads c(k-1) (paid[i].line5a for IT-196 line 5, careGuess for the NJ care credit),
    // runs the state and local returns (New York pair choice made here), sets c(k)'s tax-paid values, then the federal
    // returns on c(k) (federal pair choice made here) and c(k)'s care credit. fix: both pair choices fixed (rule L6).
    function runPass(fix) {
      if (nyPair && fix) {
        ny = returns.map(function (R, i) { return nyPart(R, i, fix.ny); });
        choice.ny = fix.ny;
      } else if (nyPair) {
        var nyc = pairChoose(function (m) { return returns.map(function (R, i) { return nyPart(R, i, m); }); }, nyPairTax);
        ny = nyc.results; choice.ny = nyc.choice;
      } else {
        ny = returns.map(function (R, i) { return nyPart(R, i, 'auto'); });
      }
      nj = returns.map(function (R, i) { return H.njResident ? njReturn(R, ny[i], careGuess[i], ny[i].yk || null) : nonres[i]; });
      paid = returns.map(function (R, i) { return statePaid(R, taxes(i)); });
      if (pairRule && fix) {
        fed = returns.map(function (R, i) { return fedReturn(R, paid[i], fix.federal); });
        choice.federal = fix.federal;
      } else if (pairRule) {
        var fc = pairChoose(function (m) { return returns.map(function (R, i) { return fedReturn(R, paid[i], m); }); },
                            function (x) { return x.total; });
        fed = fc.results; choice.federal = fc.choice;
      } else {
        fed = returns.map(function (R, i) { return fedReturn(R, paid[i], 'auto'); });
      }
      careGuess = fed.map(function (f) { return f.careAllowed; });
    }
    // Rule L1: per return, the four tax-paid values then the federal care credit allowed, in cents; A's then B's.
    function carried(t) {
      var c = [];
      returns.forEach(function (R, i) {
        taxPaidParts(R, t ? t(i) : { ny: 0, nj: 0, nyc: 0, yonkers: 0 }).forEach(function (x) { c.push(cents(x)); });
        c.push(t ? cents(careGuess[i]) : 0);
      });
      return c;
    }
    // Rules L2 to L4 (and L7): one run from c(0), stopping at the first c(k) equal in cents to an earlier c(j).
    function runLoop(fix) {
      careGuess = returns.map(function () { return 0; });                       // L2: care credit 0
      paid = returns.map(function (R) { return statePaid(R, { ny: 0, nyc: 0, yonkers: 0, nj: 0 }); });
      var seen = {}, passes = [];
      seen[carried(null).join('|')] = 0;
      for (var k = 1; k <= iterationLimit; k++) {
        runPass(fix); iterations++;
        var c = carried(taxes);
        passes.push({ pass: k, c: c, ny: ny, nj: nj, fed: fed, paid: paid, choice: { federal: choice.federal, ny: choice.ny } });
        var key = c.join('|');
        if (seen[key] !== undefined) return { cycle: passes.slice(seen[key]), limitHit: false };
        seen[key] = k;
      }
      return { cycle: null, last: passes[passes.length - 1], limitHit: true };
    }
    // Rule L5: every carried value spans at most 1.00 over the passes of the cycle.
    function withinDollar(cycle) {
      return cycle[0].c.every(function (x, e) {
        var lo = x, hi = x;
        cycle.forEach(function (p) { lo = Math.min(lo, p.c[e]); hi = Math.max(hi, p.c[e]); });
        return hi - lo <= 1.00 + 1e-9;
      });
    }
    function quiet() {}
    function passTaxes(p) {
      var rv = returns.map(function (R, i) { return returnValues(R, h, p.ny[i], p.nj[i], p.fed[i], quiet); });
      var total = returns.length === 1 ? rv[0].total_tax : householdValues(rv, h).total_tax;
      return { total: total, fed: rv.reduce(function (a, v) { return a + v.fed_total_tax; }, 0) };
    }
    // Lowest household total_tax; equal: lowest sum of fed_total_tax; equal: the earlier candidate in list order.
    function lowestTax(candidates) {
      var best = null, bestT = null;
      candidates.forEach(function (p) {
        var t = passTaxes(p);
        if (best === null || t.total < bestT.total || (t.total === bestT.total && t.fed < bestT.fed)) { best = p; bestT = t; }
      });
      return best;
    }
    var report, didNotConverge = false;
    var first = runLoop(null);
    if (first.limitHit) {                                                       // L7: pass at the limit, warning
      report = first.last; didNotConverge = true;
    } else if (withinDollar(first.cycle)) {                                     // L5 (a settled loop is a cycle of one)
      report = lowestTax(first.cycle);
    } else if (!pairRule) {                                                     // L6, one return
      report = lowestTax(first.cycle); didNotConverge = true;
    } else {                                                                    // L6, married filing separately
      var qualifying = [];
      ['standard', 'itemize'].forEach(function (fc) {
        (nyPair ? ['standard', 'itemize'] : [null]).forEach(function (nc) {
          var run = runLoop({ federal: fc, ny: nc });
          if (!run.limitHit && withinDollar(run.cycle)) qualifying = qualifying.concat(run.cycle);
        });
      });
      report = qualifying.length ? lowestTax(qualifying) : lowestTax(first.cycle);
      didNotConverge = true;
    }
    if (didNotConverge) warn('Federal / state interaction did not converge.');
    ny = report.ny; nj = report.nj; fed = report.fed; paid = report.paid; choice = report.choice;

    var rv = returns.map(function (R, i) { return returnValues(R, h, ny[i], nj[i], fed[i], warn); });
    var rd = returns.map(function (R, i) { return returnDetail(R, ny[i], nj[i], fed[i], paid[i]); });
    var donations = returns.reduce(function (a, R) { return a + R.donations; }, 0);
    var out = { filingStatus: h.status, home: h.home, values: null, warnings: warnings, detail: null };
    if (returns.length === 1) {
      out.values = rv[0];
      out.detail = Object.assign({ year: h.year, iterations: iterations }, rd[0]);
    } else {
      out.values = householdValues(rv, h);
      // Spec 17.6: household credit keys and fed_balance are the two returns added in exact cents.
      if (h.ssAny) {
        ['credit', 'a', 'b', 'balance'].forEach(function (k, n) {
          var key = ['fed_excess_ss_credit', 'fed_excess_ss_credit_a', 'fed_excess_ss_credit_b', 'fed_balance'][n];
          out.values[key] = reportCents(returns[0].ssCents[k] + returns[1].ssCents[k]);
        });
      }
      out.detail = { year: h.year, iterations: iterations, returns: rd, pairChoice: choice };
      out.returns = returns.map(function (R, i) { return { spouse: R.people[0], values: rv[i] }; });
    }
    // Present only when an HSA was entered, so households without one keep the same detail as before HSA was added.
    if (h.hsaInfo.anyEntered) {
      out.detail.hsa = { coverage: h.hsaInfo.coverage, limits: h.hsaInfo.limits, spouses: h.hsaInfo.spouses.map(function (x) {
        return { entered: x.entered, age55: x.age55, afterNoSalaryRule: x.c, catchUpPart: x.k, basePart: x.b,
                 afterLegalLimit: x.allowed, afterSalaryClamp: x.afterSalaryClamp };
      }) };
    }
    out._donations = donations;
    // W-4 helper draft section 4: the helper reads the cleaned work state, salary and Yonkers worker flag.
    out._helperPeople = sp.map(function (s) {
      return { workState: s.workState, salary: s.salary, yonkersWorker: s.yonkersWorker,
               k401: s.k401, healthPremiums: s.health, healthFsa: s.healthFsa, hsa: s.hsa, dcfsa: s.dcfsa };
    });
    out._year = h.year;
    return out;
  }

  // ---------------------------------------------------------------------------
  // WITHHOLDING HELPER (docs/spec.md section 16, Pub 505 Worksheet 1-5 per tax). Runs on the finished result and
  // never changes it. Every amount is an integer: cents for stub entries and projections, whole dollars after.
  // ---------------------------------------------------------------------------
  // R30 decision 7 (draft D2, section 7.9): warn above this share of gross pay per paycheck; a page choice, every year.
  var HELPER_EXTRA_WARN_PERCENT = 50;
  var HELPER_TAXES = ['fed', 'ny', 'nyc', 'yonkers', 'nj'];
  var HELPER_TAX_NAMES = { fed: 'federal', ny: 'New York State', nyc: 'New York City', yonkers: 'Yonkers', nj: 'New Jersey' };
  var HELPER_FREQUENCIES = ['weekly', 'biweekly', 'semimonthly', 'monthly'];
  var HELPER_DUE_DATE_KEYS = { fed: 'fedLastDueDate', ny: 'nyLastDueDate', nyc: 'nyLastDueDate', yonkers: 'nyLastDueDate', nj: 'njLastDueDate' };

  function isJsonObject(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function isFiniteNumber(v) { return typeof v === 'number' && isFinite(v); }
  function isBlankEntry(v) { return v === undefined || v === null || v === ''; }
  // Ruling 1 (exact arithmetic): helper amounts are BigInt cents or dollars; Number only for the reported value.
  var B0 = BigInt(0), B1 = BigInt(1), B2 = BigInt(2), B10 = BigInt(10), B50 = BigInt(50), B99 = BigInt(99), B100 = BigInt(100);
  function big(x) { return BigInt(x); }
  function bmax(a, b) { return a > b ? a : b; }
  function bmin(a, b) { return a < b ? a : b; }
  // Exact floor of a / b for BigInt a >= 0, b > 0 (BigInt division truncates, which is floor here).
  function floorDiv(a, b) { return a / b; }
  function ceilDiv(a, b) { return (a + b - B1) / b; }
  // Draft terms "Cents": half up to the cent of the number's decimal value (its shortest round-trip string), exact.
  function toCentsInt(v) {
    var m = /^(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/.exec(String(v));
    var digits = m[1] + (m[2] || ''), exp = (m[3] ? Number(m[3]) : 0) - (m[2] || '').length + 2;
    if (exp >= 0) return big(digits) * B10 ** big(exp);
    var div = B10 ** big(-exp);
    return (big(digits) + div / B2) / div;
  }

  // Draft section 3: a paystub is given when it is a JSON object with at least one of its 14 entries not blank.
  function paystubGiven(s) {
    if (!isJsonObject(s)) return false;
    if (['frequency', 'checksLeft', 'checksBeforeChange', 'payPerCheck'].some(function (k) { return !isBlankEntry(s[k]); })) return true;
    return ['withheldToDate', 'withheldPerCheck'].some(function (g) {
      var o = s[g];
      return isJsonObject(o) && HELPER_TAXES.some(function (j) { return !isBlankEntry(o[j]); });
    });
  }

  // Draft section 5: for an active person, whether tax j is required ('R'), optional ('O') or neither (null), and the
  // form line for an extra (null when the person's return has none, R3). The home is read only through HOME_LAYOUT.
  function helperRole(p, j, H) {
    var ny = p.workState === 'NY', nj = p.workState === 'NJ';
    if (j === 'fed') return { kind: 'R', line: 'W4_STEP4C' };
    if (j === 'ny') return ny ? { kind: 'R', line: 'IT2104_LINE3' } : { kind: nj && H.nyResident ? 'O' : null, line: null };
    if (j === 'nyc') return H.nycResident && ny ? { kind: 'R', line: 'IT2104_LINE4' } : { kind: H.nycResident && nj ? 'O' : null, line: null };
    if (j === 'yonkers') {
      if (H.yonkersResident && ny) return { kind: 'R', line: 'IT2104_LINE5' };
      if (p.yonkersWorker) return { kind: 'R', line: null };
      return { kind: H.yonkersResident && nj ? 'O' : null, line: null };
    }
    return nj ? { kind: 'R', line: 'NJW4_LINE5' } : { kind: H.njResident && ny ? 'O' : null, line: null };
  }

  // Draft section 7.4: D split over the eligible people E (one, or two on a joint return); exact integers.
  function helperSplit(D, E, a) {
    var d = {};
    if (E.length === 1) { d[E[0].index] = D; return d; }
    var w1, w2;
    if (a === null) {
      w1 = E[0].pay * big(E[0].n); w2 = E[1].pay * big(E[1].n);
      if (w1 === B0 && w2 === B0) { w1 = B1; w2 = B1; }
    } else { w1 = big(a); w2 = big(10000 - a); }
    var small = w1 <= w2 ? 0 : 1, ws = small === 0 ? w1 : w2, W = w1 + w2;
    var dSmall = (B2 * D * ws + W) / (B2 * W);
    d[E[small].index] = dSmall;
    d[E[1 - small].index] = D - dSmall;
    return d;
  }

  // Draft section 8 general form; null when a parameter is null.
  function penaltyFigure(Tp, paid, pct, floorAmt) {   // Tp, paid: BigInt dollars
    if (pct === null || pct === undefined || floorAmt === null || floorAmt === undefined) return null;
    var required = Tp > B0 ? floorDiv(Tp * big(pct) + B99, B100) : B0;
    var byPercent = bmax(B0, required - paid);
    var bySmall = bmax(B0, Tp - paid - big(floorAmt) + B1);
    return Number(bmin(byPercent, bySmall));
  }

  // Draft sections 3 to 9. args: { year, filingStatus, home, people: [{ workState, salary, yonkersWorker, paystub }],
  // withholdingPlan, returns: [values per return] }. Returns the withholdingPlan object, or null when not requested.
  function planWithholding(args) {
    var WP = PARAMS[args.year].withholding, H = HOME_LAYOUT[args.home], layout = STATUS_LAYOUT[args.filingStatus];
    var warnings = [];
    function warn(m) { if (warnings.indexOf(m) < 0) warnings.push(m); }
    var people = [], onReturns = [];
    layout.returns.forEach(function (ppl) { ppl.forEach(function (i) { onReturns.push(i); }); });
    onReturns.forEach(function (i) {
      var c = (args.people && args.people[i]) || {};
      people[i] = { index: i, workState: c.workState === 'NY' || c.workState === 'NJ' ? c.workState : 'none',
                    salary: c.salary || 0, yonkersWorker: c.yonkersWorker === true, raw: c.paystub, given: paystubGiven(c.paystub),
                    noJob: false, active: false, n: 0, b: 0, m: 0, N: 0, pay: B0, toDate: {}, perCheck: {} };
    });
    // Section 4 "Helper requested".
    if (!onReturns.some(function (i) { return people[i].given; })) return null;

    // Checks V1 to V7, per person with a given paystub.
    onReturns.forEach(function (i) {
      var p = people[i], tag = spouseTag(i), s = p.raw;
      HELPER_TAXES.forEach(function (j) { p.toDate[j] = null; p.perCheck[j] = null; });
      if (!p.given) return;
      if (p.workState === 'none') { p.noJob = true; warn(tag + ' has no job; pay stub entries ignored.'); return; }   // V1
      var freq = null, n = null, b = 0, pay = null, u;
      if (!isBlankEntry(s.frequency)) {                                                                                // V2
        if (typeof s.frequency === 'string' && HELPER_FREQUENCIES.indexOf(s.frequency) >= 0) freq = s.frequency;
        else warn(tag + ' pay frequency is not known; use weekly, biweekly, semimonthly or monthly.');
      }
      if (freq !== null && !isBlankEntry(s.checksLeft)) {                                                              // V3
        if (!isFiniteNumber(s.checksLeft)) warn(tag + ' paychecks left is not a number; left blank.');
        else {
          var M = WP.maxChecksLeft[freq];
          u = s.checksLeft < 0 ? 0 : Math.floor(s.checksLeft);
          if (u > M) u = M;
          u += 0;
          if (u !== s.checksLeft) warn(tag + ' paychecks left must be a whole number from 0 to ' + M + '; set to ' + u + '.');
          n = u;
        }
      }
      if (freq !== null && n !== null && !isBlankEntry(s.checksBeforeChange)) {                                        // V4
        if (!isFiniteNumber(s.checksBeforeChange)) warn(tag + ' paychecks before the change is not a number; left blank.');
        else {
          u = s.checksBeforeChange < 0 ? 0 : Math.floor(s.checksBeforeChange);
          if (u > n) u = n;
          u += 0;
          if (u !== s.checksBeforeChange) warn(tag + ' paychecks before the change must be a whole number from 0 to paychecks left; set to ' + u + '.');
          b = u;
        }
      }
      function money(v, label) {                                                                                      // V5, V6
        if (isBlankEntry(v)) return null;
        if (!isFiniteNumber(v)) { warn(label + ' is not a number; left blank.'); return null; }
        if (v < 0) { warn(label + ' was negative; set to 0.'); return B0; }
        return toCentsInt(v);
      }
      pay = money(s.payPerCheck, tag + ' pay per paycheck');
      var td = isJsonObject(s.withheldToDate) ? s.withheldToDate : {}, pc = isJsonObject(s.withheldPerCheck) ? s.withheldPerCheck : {};
      HELPER_TAXES.forEach(function (j) { p.toDate[j] = money(td[j], tag + ' ' + HELPER_TAX_NAMES[j] + ' withheld so far'); });
      HELPER_TAXES.forEach(function (j) { p.perCheck[j] = money(pc[j], tag + ' ' + HELPER_TAX_NAMES[j] + ' withheld per paycheck'); });
      if (freq === null || n === null || pay === null) { warn(tag + ' withholding plan needs pay frequency, paychecks left and pay per paycheck.'); return; }  // V7
      p.active = true; p.n = n; p.b = b; p.m = n - b; p.N = WP.periodsPerYear[freq]; p.pay = pay;
    });

    // V8: the share option, read only where one return holds two people (joint).
    var a = null;
    if (layout.returns.length === 1 && layout.returns[0].length === 2) {
      var share = isJsonObject(args.withholdingPlan) ? args.withholdingPlan.extraShareA : null;
      if (!isBlankEntry(share) && isFiniteNumber(share)) {
        if (share < 0) { share = 0; warn('withholdingPlan.extraShareA must be between 0 and 1; set to 0.'); }
        else if (share > 1) { share = 1; warn('withholdingPlan.extraShareA must be between 0 and 1; set to 1.'); }
        a = Math.round(r4(share) * 10000) + 0;
      }
    }

    var plans = layout.returns.map(function (ppl, r) {
      var out = { status: 'READY', people: ppl.slice(), fed: null, ny: null, nyc: null, yonkers: null, nj: null, penalty_free: null };
      if (!ppl.some(function (i) { return people[i].given && !people[i].noJob; })) { out.status = 'NO_INPUT'; return out; }
      var incomplete = ppl.some(function (i) { return people[i].given && !people[i].noJob && !people[i].active; });
      ppl.forEach(function (i) {
        var p = people[i];
        if ((p.workState === 'NY' || p.workState === 'NJ') && p.salary > 0 && !p.given) {
          incomplete = true;
          warn(spouseTag(i) + ' works but has no pay stub entries; the withholding plan for this return is incomplete.');
        }
      });
      if (incomplete) { out.status = 'INCOMPLETE'; return out; }
      planReturn(out, ppl, args.returns[r] || {});
      return out;
    });

    function planReturn(out, ppl, vals) {
      // Every amount below is a BigInt (cents for stub sums, whole dollars after 7.2); Number() only when stored.
      function v(k) { return big(vals[k] || 0); }
      var act = ppl.map(function (i) { return people[i]; }).filter(function (p) { return p.active; });
      // Spec 17.8 (SS 10): the extra Social Security credit in whole dollars rounded down; a missing key counts as 0.
      var ssRaw = vals.fed_excess_ss_credit, ssF = isFiniteNumber(ssRaw) ? floorDiv(signedCents(ssRaw), B100) : B0;
      var T = { fed: v('fed_total_tax') - v('fed_addl_medicare_withheld') - ssF, ny: v('ny_tax'), nyc: v('nyc_tax'),
                yonkers: v('yonkers_tax'), nj: v('nj_total_tax') };
      var projected = {};
      HELPER_TAXES.forEach(function (j) {
        var personPlans = {};
        ppl.forEach(function (i) {
          var p = people[i];
          personPlans[i] = { spouse: i, line: 'NONE', share: 0, checks: p.active ? p.m : 0, extra_per_check: 0, step3_add: 0, over_per_check: 0 };
        });
        var plan = { status: null, reason: 'NONE', tax: Number(T[j]), projected_withheld: null, remaining: null, extra_total: 0,
                     direct_payment: 0, due_date: null, balance_after: null, people: null };
        out[j] = plan;
        function finish() { plan.people = ppl.map(function (i) { return personPlans[i]; }); }
        var roles = {};
        act.forEach(function (p) { roles[p.index] = helperRole(p, j, H); });
        // Section 4 "Partial entries".
        var missing = false;
        act.forEach(function (p) {
          if (roles[p.index].kind === 'R' && (p.toDate[j] === null || (p.perCheck[j] === null && p.n > 0))) {
            missing = true;
            warn(spouseTag(p.index) + ' ' + HELPER_TAX_NAMES[j] + ' withheld so far and withheld per paycheck are both needed.');
          }
        });
        if (missing) { plan.status = 'MISSING_INPUT'; finish(); return; }
        // Section 7.2.
        var P = act.reduce(function (sum, p) { return sum + (p.toDate[j] || B0) + (p.perCheck[j] || B0) * big(p.n); }, B0);
        var projectedWithheld = floorDiv(P + B50, B100);
        projected[j] = projectedWithheld;
        plan.projected_withheld = Number(projectedWithheld);
        var remaining = T[j] - projectedWithheld;
        plan.remaining = Number(remaining);
        var applicable = act.some(function (p) { return roles[p.index].kind !== null; });
        var E = act.filter(function (p) { return roles[p.index].line !== null && p.m > 0; });               // 7.3
        var anyLine = act.some(function (p) { return roles[p.index].line !== null; });
        if (!applicable && T[j] === B0 && P === B0) { plan.status = 'NOT_APPLICABLE'; plan.balance_after = Number(remaining); finish(); return; }
        if (remaining === B0) { plan.status = 'BALANCED'; plan.balance_after = 0; finish(); return; }
        if (remaining > B0) {                                                                                     // 7.5
          if (E.length) {
            plan.status = 'INCREASE';
            var d = helperSplit(remaining, E, a), extraTotal = B0;
            E.forEach(function (p) {
              var pp = personPlans[p.index], s = d[p.index], m = big(p.m);
              var e = s > B0 ? ceilDiv(s, m) : B0;
              pp.share = Number(s);
              pp.extra_per_check = Number(e);
              if (e > B0) pp.line = roles[p.index].line;
              extraTotal += e * m;
            });
            plan.extra_total = Number(extraTotal);
            plan.balance_after = Number(remaining - extraTotal);
          } else {
            if (anyLine) { plan.status = 'PAY_DIRECTLY_TOO_LATE'; plan.reason = 'TOO_LATE'; }
            else {
              plan.status = 'PAY_DIRECTLY_NO_LINE';
              if (j === 'yonkers' && act.some(function (p) { return p.yonkersWorker; })) plan.reason = 'ASK_EMPLOYER_YONKERS';
              else if (act.some(function (p) { return roles[p.index].kind === 'O'; })) plan.reason = 'OUT_OF_STATE_EMPLOYER';
              else plan.reason = 'NO_JOB_FOR_TAX';
            }
            plan.direct_payment = Number(remaining);
            var due = WP[HELPER_DUE_DATE_KEYS[j]];
            plan.due_date = due === undefined ? null : due;
            plan.balance_after = 0;
          }
          finish(); return;
        }
        var X = -remaining;
        plan.status = 'OVER_WITHHELD';
        plan.balance_after = Number(remaining);
        if (!E.length) { plan.reason = anyLine ? 'TOO_LATE' : 'NONE'; finish(); return; }   // 7.6 / 7.7 E empty
        var x = helperSplit(X, E, a);
        E.forEach(function (p) { personPlans[p.index].share = Number(x[p.index]); });
        if (j === 'fed') {                                                                                        // 7.6
          var stepSum = B0, capped = false, applied = B0, steps = {};
          E.forEach(function (p) {
            var xi = x[p.index], step = B0, m = big(p.m), N = big(p.N);
            if (xi > B0) {
              var wpc = p.perCheck.fed || B0;
              if (xi * B100 <= wpc * m) step = floorDiv(xi * N, m);
              else { step = floorDiv(wpc * N, B100); capped = true; }
              applied += floorDiv(step * m, N);
            }
            steps[p.index] = step;
            stepSum += step;
          });
          if (stepSum > B0) {
            plan.status = capped ? 'DECREASE_STEP3_CAPPED' : 'DECREASE_STEP3';
            E.forEach(function (p) {
              var pp = personPlans[p.index];
              pp.step3_add = Number(steps[p.index]);
              if (steps[p.index] > B0) pp.line = 'W4_STEP3';
            });
            plan.balance_after = Number(remaining + applied);
            finish(); return;
          }
        }
        E.forEach(function (p) { personPlans[p.index].over_per_check = Number(floorDiv(x[p.index], big(p.m))); });   // 7.6, 7.7
        finish();
      });

      // Section 7.9: large-extra warnings.
      act.forEach(function (p) {
        var eSum = B0, wSum = B0;
        HELPER_TAXES.forEach(function (j) {
          out[j].people.forEach(function (pp) { if (pp.spouse === p.index) eSum += big(pp.extra_per_check); });
          wSum += p.perCheck[j] || B0;
        });
        if (eSum <= B0) return;
        if (eSum * B100 + wSum > p.pay) warn(spouseTag(p.index) + ' extra withholding plus what is already withheld is more than each paycheck; an employer cannot withhold more than the pay, so pay the rest directly.');
        else if (eSum * B100 * B100 > big(HELPER_EXTRA_WARN_PERCENT) * p.pay) warn(spouseTag(p.index) + ' extra withholding is more than half of each paycheck.');
      });

      // Section 8: penalty-free amounts.
      var pf = { fed: null, ny: null, nj: null, provisional: WP.safeHarbourProvisional === true };
      if (out.fed.status !== 'MISSING_INPUT') {
        pf.fed = penaltyFigure(v('fed_total_tax'), projected.fed + v('fed_addl_medicare_withheld') + ssF,
                               WP.fedSafeHarbourPercent, WP.fedNoPenaltyBelow);
      }
      if (['ny', 'nyc', 'yonkers'].every(function (j) { return out[j].status !== 'MISSING_INPUT'; })) {
        var all = ppl.map(function (i) { return people[i]; });
        var k = (H.nyResident || all.some(function (p) { return p.workState === 'NY'; }) ? 1 : 0) + (H.nycResident ? 1 : 0) +
                (H.yonkersResident || all.some(function (p) { return p.yonkersWorker; }) ? 1 : 0);
        var perTax = WP.nyNoPenaltyBelowPerTax;
        pf.ny = penaltyFigure(v('ny_tax') + v('nyc_tax') + v('yonkers_tax'), projected.ny + projected.nyc + projected.yonkers,
                              WP.nySafeHarbourPercent, perTax === null || perTax === undefined ? null : perTax * k);
      }
      if (out.nj.status !== 'MISSING_INPUT') {
        var credits = v('nj_property_credit') + v('nj_eitc') + v('nj_care_credit') + v('nj_ctc');
        pf.nj = penaltyFigure(v('nj_total_tax') + credits, projected.nj + credits,
                              WP.njSafeHarbourPercent, WP.njNoPenaltyBelow);
      }
      out.penalty_free = pf;
    }

    return { returns: plans, warnings: warnings };
  }

  // ---------------------------------------------------------------------------
  // PLAN FOR NEXT YEAR, SIMPLE VIEW (docs/spec.md section 20). Runs on the finished result and never changes it.
  // BigInt cents from cleaning through the projection, whole dollars after (16.2 terms, 19.2 roundHalfUp).
  // ---------------------------------------------------------------------------
  var NEXT_TABLE_N = { 12: 12, 24: 24, 26: 26, 27: 26, 52: 52, 53: 52 };   // spec 20.2.2
  var NEXT_FORM_MONEY = { w4: ['step3', 'step4a', 'step4b', 'step4c'], it2104: ['line3', 'line4', 'line5'], njw4: ['line5'] };
  var NEXT_LINE_KEYS = { fed: ['w4', 'step4c'], ny: ['it2104', 'line3'], nyc: ['it2104', 'line4'], yonkers: ['it2104', 'line5'], nj: ['njw4', 'line5'] };

  // Spec 20.4.1: one person's nextYear entries; null when nextYear is not a JSON object.
  function cleanNextYear(raw, tag, warn) {
    if (!isJsonObject(raw)) return null;
    function grp(k) { return isJsonObject(raw[k]) ? raw[k] : {}; }
    function prior(v, path) {
      if (isBlankEntry(v)) return null;
      if (!isFiniteNumber(v)) { warn(tag + ' next-year ' + path + ' is not a number; left blank.'); return null; }
      if (v < 0) { warn(tag + ' next-year ' + path + ' was negative; set to 0.'); return B0; }
      return toCentsInt(v);
    }
    var c = { priorSalary: prior(raw.priorSalary, 'priorSalary'), priorWithheld: {}, paychecks: null };
    var pw = grp('priorWithheld');
    HELPER_TAXES.forEach(function (j) { c.priorWithheld[j] = prior(pw[j], 'priorWithheld.' + j); });
    if (!isBlankEntry(raw.paychecks)) {
      var n = raw.paychecks;
      if (isFiniteNumber(n) && Number.isInteger(n) && n >= 1 && n <= 366) c.paychecks = n + 0;
      else warn(tag + ' next-year paychecks must be a whole number from 1 to 366; left blank.');
    }
    function invalid(form, path) { form.valid = false; warn(tag + ' next-year ' + path + ' is not valid; that form is not used.'); }
    function choice(form, g, key, path, allowed) {
      var v = g[key];
      if (isBlankEntry(v)) { form[key] = null; form[key + 'Blank'] = true; return; }
      form[key + 'Blank'] = false;
      if (allowed(v)) form[key] = v; else { form[key] = null; invalid(form, path); }
    }
    function money(form, g, key, path) {
      var v = g[key];
      if (isBlankEntry(v)) form[key] = B0;
      else if (isFiniteNumber(v) && v >= 0) form[key] = toCentsInt(v);
      else { form[key] = B0; invalid(form, path); }
    }
    function count(form, g, key, path) {
      var v = g[key];
      if (isBlankEntry(v)) form[key] = 0;
      else if (isFiniteNumber(v) && Number.isInteger(v) && v >= 0) form[key] = v + 0;
      else { form[key] = 0; invalid(form, path); }
    }
    function percent(form, g, key, path) {
      var v = g[key];
      if (isBlankEntry(v)) form[key] = big(10000);
      else if (isFiniteNumber(v) && v >= 0 && v <= 100) form[key] = toCentsInt(v);
      else { form[key] = big(10000); invalid(form, path); }
    }
    function oneOf(list) { return function (v) { return typeof v === 'string' && list.indexOf(v) >= 0; }; }
    var g, f;
    g = grp('w4'); f = c.w4 = { valid: true };
    choice(f, g, 'status', 'w4.status', oneOf(['single', 'joint', 'hoh']));
    if (isBlankEntry(g.step2) || g.step2 === false) f.step2 = false;
    else if (g.step2 === true) f.step2 = true;
    else { f.step2 = false; invalid(f, 'w4.step2'); }
    NEXT_FORM_MONEY.w4.forEach(function (k) { money(f, g, k, 'w4.' + k); });
    g = grp('it2104'); f = c.it2104 = { valid: true };
    choice(f, g, 'status', 'it2104.status', oneOf(['single', 'married', 'higherSingle']));
    count(f, g, 'line1', 'it2104.line1');
    count(f, g, 'line2', 'it2104.line2');
    NEXT_FORM_MONEY.it2104.forEach(function (k) { money(f, g, k, 'it2104.' + k); });
    percent(f, g, 'nyPercent', 'it2104.nyPercent');
    percent(f, g, 'yonkersPercent', 'it2104.yonkersPercent');
    g = grp('njw4'); f = c.njw4 = { valid: true };
    choice(f, g, 'filingBox', 'njw4.filingBox', function (v) { return isFiniteNumber(v) && Number.isInteger(v) && v >= 1 && v <= 5; });
    if (f.filingBox !== null) f.filingBox += 0;
    choice(f, g, 'rate', 'njw4.rate', oneOf(['A', 'B', 'C', 'D', 'E']));
    count(f, g, 'line4', 'njw4.line4');
    money(f, g, 'line5', 'njw4.line5');
    f = c.other = { valid: true };
    choice(f, raw, 'otherStateTax', 'otherStateTax', oneOf(['no', 'yes']));
    return c;
  }

  // Spec 22.2, 22.3: the fixed-percent option of one person (workState "NY", on the returns). Null when the
  // option is off (`on` not exactly true): then nothing else of nyFlat is read and no warning is given (NF1).
  var FLAT_MILLION = BigInt(1000000);
  function cleanNyFlat(nyFlat, tag, warn) {
    if (!isJsonObject(nyFlat) || nyFlat.on !== true) return null;
    function prior(v, path) {
      if (isBlankEntry(v)) return null;
      if (!isFiniteNumber(v)) { warn(tag + ' next-year ' + path + ' is not a number; left blank.'); return null; }
      if (v < 0) { warn(tag + ' next-year ' + path + ' was negative; set to 0.'); return B0; }
      return toCentsInt(v);
    }
    function invalid(path) { warn(tag + ' next-year ' + path + ' is not valid; that form is not used.'); }
    var f = { p: null, percentBlank: false, percentInvalid: false, d: null, dInvalid: false };
    var v = nyFlat.percent, typed = 0;
    if (isBlankEntry(v)) f.percentBlank = true;
    else {
      var m = isFiniteNumber(v) && v >= 0 && v <= 100 ? /^(\d+)(?:\.(\d{1,4}))?$/.exec(String(v)) : null;
      if (m) {
        var frac = m[2] || '';
        typed = frac.length;
        f.p = big(m[1]) * big(10000) + big((frac + '0000').slice(0, 4));    // millionths of pay, from the decimal string
      } else { f.percentInvalid = true; invalid('nyFlat.percent'); }
    }
    var dv = nyFlat.percentDecimals;
    if (isBlankEntry(dv)) f.d = f.percentBlank ? 1 : typed;                                  // a blank percent: one decimal
    else if (isFiniteNumber(dv) && Number.isInteger(dv) && dv >= typed && dv <= 4) f.d = dv + 0;
    else { f.dInvalid = true; invalid('nyFlat.percentDecimals'); }
    f.step = f.d === null ? null : B10 ** big(4 - f.d);
    f.wOwn = prior(nyFlat.priorWithheld, 'nyFlat.priorWithheld');
    var a0 = prior(nyFlat.priorPreTax, 'nyFlat.priorPreTax');
    f.A0 = a0 === null ? B0 : a0;
    return f;
  }
  // Spec 22.4.3: F(q) = roundHalfUp(q x B', 1,000,000) cents.
  function flatAmount(q, base) { return (B2 * q * base + FLAT_MILLION) / (B2 * FLAT_MILLION); }

  // Spec 16.7.4 with explicit weights (20.5.3: next year's salary in cents, or a and 10,000 - a).
  function nextSplit(D, E, weights) {
    var d = {};
    if (E.length === 1) { d[E[0].index] = D; return d; }
    var w1 = weights[0], w2 = weights[1];
    if (w1 === B0 && w2 === B0) { w1 = B1; w2 = B1; }
    var small = w1 <= w2 ? 0 : 1, ws = small === 0 ? w1 : w2, W = w1 + w2;
    var dSmall = (B2 * D * ws + W) / (B2 * W);
    d[E[small].index] = dSmall;
    d[E[1 - small].index] = D - dSmall;
    return d;
  }

  // Spec 20.4 to 20.6. args: { year, filingStatus, home, people: [{ workState, salary, yonkersWorker, k401,
  // healthPremiums, healthFsa, hsa, dcfsa, nextYear }], withholdingPlan, returns: [values per return] }.
  // Returns the nextYearPlan object, or null when the plan is not requested.
  function planNextYear(args) {
    var year = args.year, H = HOME_LAYOUT[args.home], layout = STATUS_LAYOUT[args.filingStatus];
    var PC = PARAMS[year] && PARAMS[year].paycheck, WP = (PARAMS[year] && PARAMS[year].withholding) || {};
    var warnings = [];
    function warn(m) { if (warnings.indexOf(m) < 0) warnings.push(m); }
    var onReturns = [];
    layout.returns.forEach(function (ppl) { ppl.forEach(function (i) { onReturns.push(i); }); });
    var rawPeople = args.people || [];
    if (!onReturns.some(function (i) { return rawPeople[i] && isJsonObject(rawPeople[i].nextYear); })) return null;

    var people = [];
    onReturns.forEach(function (i) {
      var c = rawPeople[i] || {};
      function cents(x) { return toCentsInt(isFiniteNumber(x) && x > 0 ? x : 0); }
      var p = people[i] = { index: i, workState: c.workState === 'NY' || c.workState === 'NJ' ? c.workState : 'none',
                            yonkersWorker: c.yonkersWorker === true, S: cents(c.salary), a_k: cents(c.k401),
                            a_h: cents(c.healthPremiums), a_f: cents(c.healthFsa), a_s: cents(c.hsa), a_d: cents(c.dcfsa) };
      p.working = p.workState !== 'none';
      p.ny = cleanNextYear(c.nextYear, spouseTag(i), warn);
      p.flat = p.ny !== null && p.workState === 'NY' ? cleanNyFlat(c.nextYear.nyFlat, spouseTag(i), warn) : null;   // 22.2
      p.P = p.ny ? p.ny.paychecks : null;
      p.N = p.P !== null && NEXT_TABLE_N[p.P] !== undefined ? NEXT_TABLE_N[p.P] : null;
      p.unchanged = !p.working || (p.ny !== null && p.ny.priorSalary !== null && p.ny.priorSalary === p.S);
      if (p.P !== null) {
        var Pb = big(p.P);
        p.g = pcRound(p.S, Pb);
        var k = pcRound(p.a_k, Pb), h = pcRound(p.a_h, Pb), f = pcRound(p.a_f, Pb), s = pcRound(p.a_s, Pb), d = pcRound(p.a_d, Pb);
        p.wFed = bmax(B0, p.g - k - h - f - s - d);
        p.wNj = bmax(B0, p.g - k);
        p.cafe = h + f + s + d;
      }
    });

    // 20.4.1 household: the share, joint with two working people only.
    var a = null;
    if (layout.returns.length === 1 && layout.returns[0].length === 2 &&
        layout.returns[0].every(function (i) { return people[i].working; })) {
      var share = isJsonObject(args.withholdingPlan) ? args.withholdingPlan.extraShareA : null;
      if (!isBlankEntry(share) && isFiniteNumber(share)) {
        if (share < 0) { share = 0; warn('withholdingPlan.extraShareA must be between 0 and 1; set to 0.'); }
        else if (share > 1) { share = 1; warn('withholdingPlan.extraShareA must be between 0 and 1; set to 1.'); }
        a = Math.round(r4(share) * 10000) + 0;
      }
    }

    // The form a tax needs from a person (20.4.3 check 4).
    function formFor(p, j, role) {
      if (role.kind === 'O') return 'other';
      if (j === 'fed') return 'w4';
      if (j === 'nj') return 'njw4';
      return 'it2104';
    }
    function formMissing(p, form) {
      var c = p.ny;
      if (form === 'w4') return c.w4.statusBlank;
      if (form === 'it2104') return c.it2104.statusBlank;
      if (form === 'njw4') return c.njw4.rateBlank && c.njw4.filingBoxBlank;
      return c.other.otherStateTaxBlank;
    }
    function yonkersLastEdge(N) { var L = PC.yonkers.nonresidentLines[N]; return big(L[L.length - 1][0]); }
    function yonkersV(p) { return pcRound(p.wFed * p.ny.it2104.yonkersPercent, big(10000)); }
    function exactBlock(p, j, role) {
      if (!PC) return 'NO_TABLES';
      if (p.ny === null || p.P === null) return 'PAYCHECKS_MISSING';
      // Spec 20.4.3 table order, checks 3 to 7 (case 14: nj FORMS_MISSING at 10 paychecks).
      var form = formFor(p, j, role);
      if (formMissing(p, form)) return 'FORMS_MISSING';
      if (p.N === null) return 'PAYCHECKS_NOT_COVERED';
      if (!p.ny[form].valid) return 'FORM_ENTRY_INVALID';
      if (role.kind === 'O' && p.ny.other.otherStateTax === 'yes') return 'OTHER_STATE_TAX_TAKEN_OUT';
      if (j === 'yonkers' && p.yonkersWorker && yonkersV(p) < yonkersLastEdge(p.N)) return 'YONKERS_LOW_PAY';
      return null;
    }
    // 20.5.1: the readings per paycheck (cents, BigInt) for an R/O person on the exact route;
    // lineCents, when given, replaces the person's change line for j (x_ij(v)).
    function readings(p, j, role, lineCents) {
      if (role.kind === 'O') return [B0];
      var c = p.ny, N = p.N, w = p.wFed, out = [];
      if (lineCents !== undefined) {
        var lk = NEXT_LINE_KEYS[j];
        c = Object.assign({}, c);
        c[lk[0]] = Object.assign({}, c[lk[0]]);
        c[lk[0]][lk[1]] = lineCents;
      }
      function b(x) { return big(x); }
      if (j === 'fed') {
        var W = c.w4;
        [false, true].forEach(function (r) {
          out.push(b(fedPaycheck(year, w, N, W.status, W.step2, W.step3, W.step4a, W.step4b, W.step4c, r)));
        });
        return out;
      }
      if (j === 'nj') {
        var J = c.njw4, rt = J.rate !== null ? J.rate : (J.filingBox === 1 || J.filingBox === 3 ? 'A' : 'B');
        out.push(b(njPaycheck(p.wNj, N, rt, J.line4, J.line5, year).total));
        if (p.cafe > B0) out.push(b(njPaycheck(bmax(B0, p.wNj - p.cafe), N, rt, J.line4, J.line5, year).total));
        return out;
      }
      var T = c.it2104, st = T.status === 'married' ? 'married' : 'single', higher = T.status === 'higherSingle';
      if (j === 'ny') {
        var pct = H.nyResident ? 10000 : T.nyPercent;
        out.push(b(nysPaycheck(year, w, N, st, T.line1, T.line3, pct).total));
        if (higher) out.push(nysBaseBig(year, w, N, 'single', T.line1, pct, 'married') + T.line3);
        return out;
      }
      if (j === 'nyc') {
        out.push(b(nycPaycheck(year, w, N, st, T.line2, T.line4).total));
        if (higher) {
          var C = PC.nyc;
          out.push(nyMethod2(w, N, C.tableB.married, C.tableC, C.method2[N], T.line2).base + T.line4);
        }
        return out;
      }
      if (H.yonkersResident && p.workState === 'NY') {
        out.push(b(yonkersResidentPaycheck(year, w, N, st, T.line1, T.line5).total));
        if (higher) {
          var sb = nysBaseBig(year, w, N, 'single', T.line1, 10000, 'married');
          out.push(pcRound(sb * big(PC.yonkers.residentRate), big(10000)) + T.line5);
        }
        return out;
      }
      out.push(b(yonkersNonresidentPaycheck(w, N, T.yonkersPercent, year)));
      return out;
    }

    var x = {};   // x[i][j]: the reading used per paycheck, for 20.5.8

    // Spec 22.4 to 22.6: `ny` on a return with a flat person. t and fields are the TaxNext and FieldNext rows as
    // the caller built them; RO are all R/O people for `ny` on the return, flat and table.
    function planFlatNy(t, fields, ppl, work, roles, RO, T) {
      var M = FLAT_MILLION;
      t.flatBlockedBy = null; t.flatBlockedSpouse = null;
      var flats = work.filter(function (p) { return p.flat; });
      var tableRO = RO.filter(function (p) { return !p.flat; });
      var first = people[ppl[0]], priorAmt = first.ny ? first.ny.priorWithheld.ny : null;
      var info = {};
      flats.forEach(function (p) {
        var f = p.flat, o = info[p.index] = { W: null, priorBase: null, base: null, gap: B0, code: null, N: B0, nowKnown: true };
        if (f.wOwn !== null) o.W = f.wOwn;                                                              // 22.4.1
        else if (priorAmt !== null && RO.length === 1 && RO[0] === p) o.W = priorAmt;
        var S = p.ny.priorSalary;
        var w = S === null ? null : bmax(B0, S - f.A0), w2 = bmax(B0, p.S - p.a_k - p.a_h - p.a_f - p.a_s - p.a_d);
        o.own = !f.percentBlank && o.W !== null;                                                        // 22.4.2 own base, else 22.4.3 pay base
        if (o.own) {
          if (f.p !== null && f.p > B0) {
            o.priorBase = floorDiv(o.W * M, f.p);
            if (S !== null) {
              var rd = [];
              if (S > B0) rd.push(floorDiv(o.W * M * p.S, f.p * S));
              if (w > B0) rd.push(floorDiv(o.W * M * w2, f.p * w));
              if (rd.length) { o.base = rd.reduce(bmin); o.gap = rd.reduce(bmax) - o.base; }
            }
          }
        } else o.base = w2;
        if (!f.percentBlank) { if (o.base !== null && f.p !== null) o.N = flatAmount(f.p, o.base); }   // 22.4.4
        else if (o.W !== null && S !== null && w > B0) o.N = floorDiv(o.W * w2, w);
        else o.nowKnown = false;
        if (f.percentInvalid || f.dInvalid) o.code = 'FLAT_ENTRY_INVALID';                              // 22.5.1 checks 2 and 4
        else if (o.own ? (f.p === B0 || o.W === B0 || S === null || o.base === null || o.base === B0) : o.base === B0) o.code = 'FLAT_BASE_UNKNOWN';
      });
      flats.some(function (p) {
        if (!info[p.index].code) return false;
        t.flatBlockedBy = info[p.index].code; t.flatBlockedSpouse = p.index; return true;
      });

      // The table part (20.4.3 over the table R/O people only).
      var tableRoute = 'FLAT';
      if (tableRO.length) {
        for (var q = 0; q < tableRO.length; q++) {
          var code = exactBlock(tableRO[q], 'ny', roles[tableRO[q].index]);
          if (code) { t.exactBlockedBy = code; t.exactBlockedSpouse = code === 'NO_TABLES' ? null : tableRO[q].index; break; }
        }
        if (!ppl.every(function (i) { return people[i].flat || people[i].unchanged; })) t.simpleBlockedBy = 'PAY_CHANGED';
        else if (priorAmt === null) t.simpleBlockedBy = 'PRIOR_WITHHELD_BLANK';
        tableRoute = t.exactBlockedBy === null ? 'EXACT' : t.simpleBlockedBy === null ? 'SIMPLE' : 'NONE';
      }
      var sumW = flats.reduce(function (sum, p) { return sum + (info[p.index].W || B0); }, B0);
      if (t.flatBlockedBy === null && tableRoute === 'SIMPLE') {
        flats.some(function (p) {                                                                       // check 5a
          if (info[p.index].W !== null) return false;
          t.flatBlockedBy = 'FLAT_WITHHELD_NEEDED'; t.flatBlockedSpouse = p.index; return true;
        });
        if (t.flatBlockedBy === null && sumW > priorAmt) t.flatBlockedBy = 'FLAT_WITHHELD_ABOVE_TOTAL';  // check 5
      }

      function flatOut(p, blocked, target, write) {
        var f = p.flat, o = info[p.index], now = blocked || !o.nowKnown ? null : o.N;
        fields[p.index].flat = {
          percentNow: f.p === null ? null : Number(f.p), decimals: f.d, step: f.step === null ? null : Number(f.step),
          priorWithheld: o.W === null ? null : Number(o.W), priorBase: o.priorBase === null ? null : Number(o.priorBase),
          base: o.base === null ? null : Number(o.base), baseGap: blocked ? 0 : Number(o.gap), nowKnown: o.nowKnown,
          takenOutNow: now === null ? null : Number(now), target: target === null ? null : Number(target),
          percentWrite: write === null ? null : Number(write),
          takenOutAfter: write !== null ? Number(flatAmount(write, o.base)) : now === null ? null : Number(now) };
      }
      function noPlan() {
        t.status = 'NO_PLAN'; t.route = 'NONE';
        flats.forEach(function (p) { flatOut(p, true, null, null); });
      }
      if (t.flatBlockedBy !== null || tableRoute === 'NONE') { noPlan(); return; }

      // 22.5.2 projection and balance.
      var Ctable = B0, gapSum = B0, xs = {};
      if (tableRoute === 'EXACT') {
        tableRO.forEach(function (p) {
          var rd = readings(p, 'ny', roles[p.index]), lo = rd.reduce(bmin), hi = rd.reduce(bmax), Pb = big(p.P);
          xs[p.index] = lo;
          Ctable += lo * Pb;
          gapSum += (hi - lo) * Pb;
        });
      } else if (tableRoute === 'SIMPLE') Ctable = priorAmt - sumW;
      var C = Ctable, tolSum = B0;
      flats.forEach(function (p) {
        var o = info[p.index];
        C += o.N;                                                                                       // N_i, 22.4.4
        tolSum += ceilDiv(p.flat.step * o.base, M);
      });
      var projected = floorDiv(C + B50, B100), balance = T - projected;

      // 22.5.3 the percent to set. A blank-percent return never stops at step 1 (Flat percent 8).
      var blankReturn = flats.some(function (p) { return p.flat.percentBlank; });
      var s = {}, target = {}, qs = {};
      flats.forEach(function (p) { s[p.index] = B0; target[p.index] = null; qs[p.index] = p.flat.p; });
      if (balance !== B0 || blankReturn) {
        var mag = balance < B0 ? -balance : balance, sign = balance < B0 ? -B1 : B1;
        var split = balance === B0 ? null : nextSplit(mag, flats, a === null ? flats.map(function (p) { return p.S; }) : [big(a), big(10000 - a)]);
        var above = null;
        flats.forEach(function (p) {
          var o = info[p.index], step = p.flat.step;
          s[p.index] = split === null ? B0 : sign * split[p.index];
          var G = target[p.index] = o.N + B100 * s[p.index];
          var k = G <= B0 ? B0 : ceilDiv((B2 * G - B1) * M, B2 * step * o.base);
          qs[p.index] = k * step;
          if (above === null && qs[p.index] > M) above = p.index;
        });
        if (above !== null) { t.flatBlockedBy = 'FLAT_ABOVE_ALL_PAY'; t.flatBlockedSpouse = above; noPlan(); return; }   // check 6
      }
      t.route = tableRoute;
      t.projected = Number(projected);
      t.balance = Number(balance);
      t.tolerance = Number(ceilDiv(tolSum, B100));
      if (tableRoute === 'EXACT') {
        t.readingGap = Number(ceilDiv(gapSum, B100));
        Object.keys(xs).forEach(function (i) { (x[i] = x[i] || {}).ny = xs[i]; });
      }
      var writes = {};
      flats.forEach(function (p) { writes[p.index] = null; fields[p.index].share = Number(s[p.index]); });
      if (balance === B0 && !blankReturn) {                                                            // step 1
        t.status = 'BALANCED'; t.balanceAfter = 0;
      } else {
        var C2 = Ctable;                                                                                 // step 5
        flats.forEach(function (p) { C2 += flatAmount(qs[p.index], info[p.index].base); });
        var after = T - floorDiv(C2 + B50, B100);
        if (balance > B0 || (balance < B0 && after > balance)) {                                        // steps 6a, 6b
          t.status = balance > B0 ? 'INCREASE' : 'DECREASE';
          t.balanceAfter = Number(after);
          flats.forEach(function (p) { if (p.flat.percentBlank || qs[p.index] !== p.flat.p) writes[p.index] = qs[p.index]; });
        } else if (!blankReturn) {                                                                       // step 6c
          t.status = 'OVER_WITHHELD'; t.reason = 'UNDER_A_STEP'; t.balanceAfter = Number(balance);
        } else {                                                                                         // step 6d
          var Ck = Ctable;
          flats.forEach(function (p) {
            if (p.flat.percentBlank) { writes[p.index] = qs[p.index]; Ck += flatAmount(qs[p.index], info[p.index].base); }
            else Ck += info[p.index].N;
          });
          var afterK = T - floorDiv(Ck + B50, B100);
          t.balanceAfter = Number(afterK);
          if (afterK === B0) t.status = 'BALANCED';
          else { t.status = 'OVER_WITHHELD'; t.reason = 'UNDER_A_STEP'; }
        }
      }
      flats.forEach(function (p) {
        if (writes[p.index] !== null) fields[p.index].line = 'NY_FLAT_PERCENT';
        flatOut(p, false, target[p.index], writes[p.index]);
      });
    }

    var returnsOut = layout.returns.map(function (ppl, r) {
      var vals = args.returns[r] || {};
      function v(k) { return big(vals[k] || 0); }
      var ssRaw = vals.fed_excess_ss_credit, ssF = isFiniteNumber(ssRaw) ? floorDiv(signedCents(ssRaw), B100) : B0;
      var Tall = { fed: v('fed_total_tax') - v('fed_addl_medicare_withheld') - ssF, ny: v('ny_tax'), nyc: v('nyc_tax'),
                   yonkers: v('yonkers_tax'), nj: v('nj_total_tax') };
      var out = { people: ppl.slice() };
      HELPER_TAXES.forEach(function (j) {
        var T = Tall[j], fields = {};
        ppl.forEach(function (i) {
          var p = people[i];
          fields[i] = { spouse: i, line: 'NONE', share: 0, paychecks: p.working && p.P !== null ? p.P : 0, add: 0, current: null, write: null };
        });
        var t = { status: null, reason: 'NONE', route: 'NONE', exactBlockedBy: null, exactBlockedSpouse: null, simpleBlockedBy: null,
                  tax: Number(T), projected: null, balance: null, balanceAfter: null, tolerance: 0, readingGap: 0,
                  directPayment: 0, dueDate: null, people: null };
        out[j] = t;
        function finish() { t.people = ppl.map(function (i) { return fields[i]; }); }
        var work = ppl.map(function (i) { return people[i]; }).filter(function (p) { return p.working; });
        var roles = {};
        work.forEach(function (p) { roles[p.index] = helperRole(p, j, H); });
        var RO = work.filter(function (p) { return roles[p.index].kind !== null; });
        if (!RO.length && T === B0) {
          t.status = 'NOT_APPLICABLE';
          ppl.forEach(function (i) { fields[i].paychecks = 0; });                                   // 20.4.3, Simple plan 14
          finish(); return;
        }
        if (j === 'ny' && work.some(function (p) { return p.flat; })) { planFlatNy(t, fields, ppl, work, roles, RO, T); finish(); return; }

        // 20.4.3 routes.
        for (var q = 0; q < RO.length; q++) {
          var code = exactBlock(RO[q], j, roles[RO[q].index]);
          if (code) { t.exactBlockedBy = code; t.exactBlockedSpouse = code === 'NO_TABLES' ? null : RO[q].index; break; }
        }
        var first = people[ppl[0]], priorAmt = first.ny ? first.ny.priorWithheld[j] : null;
        if (!ppl.every(function (i) { return people[i].unchanged; })) t.simpleBlockedBy = 'PAY_CHANGED';
        else if (priorAmt === null) t.simpleBlockedBy = 'PRIOR_WITHHELD_BLANK';
        if (t.exactBlockedBy === null) t.route = 'EXACT';
        else if (t.simpleBlockedBy === null) t.route = 'SIMPLE';
        else { t.status = 'NO_PLAN'; finish(); return; }
        var exact = t.route === 'EXACT';

        // 20.5.2 projection.
        var C = B0, gapSum = B0;
        if (exact) {
          RO.forEach(function (p) {
            var rd = readings(p, j, roles[p.index]);
            var lo = rd.reduce(bmin), hi = rd.reduce(bmax), Pb = big(p.P);
            (x[p.index] = x[p.index] || {})[j] = lo;
            C += lo * Pb;
            gapSum += (hi - lo) * Pb;
          });
          t.readingGap = Number(ceilDiv(gapSum, B100));
        } else C = priorAmt;
        var projected = floorDiv(C + B50, B100), balance = T - projected;
        t.projected = Number(projected);
        t.balance = Number(balance);
        var E = work.filter(function (p) { return roles[p.index].line !== null; });
        function cur(p) { var k = NEXT_LINE_KEYS[j]; return p.ny[k[0]][k[1]]; }
        t.tolerance = E.reduce(function (sum, p) { return p.P !== null ? sum + p.P - 1 : sum; }, 0);
        function weights(Es) { return a === null ? Es.map(function (p) { return p.S; }) : [big(a), big(10000 - a)]; }

        if (balance === B0) { t.status = 'BALANCED'; t.balanceAfter = 0; finish(); return; }
        if (balance > B0) {
          if (!E.length) {                                                                              // 20.5.3 step 1
            t.status = 'PAY_DIRECTLY';
            if (j === 'yonkers' && work.some(function (p) { return p.yonkersWorker; })) t.reason = 'ASK_EMPLOYER_YONKERS';
            else if (RO.some(function (p) { return roles[p.index].kind === 'O'; })) t.reason = 'OUT_OF_STATE_EMPLOYER';
            else t.reason = 'NO_JOB_FOR_TAX';
            t.directPayment = Number(balance);
            var due = WP[HELPER_DUE_DATE_KEYS[j]];
            t.dueDate = due === undefined ? null : due;
            t.balanceAfter = 0;
            finish(); return;
          }
          if (E.some(function (p) { return p.P === null; })) { t.status = 'NEED_PAYCHECKS'; finish(); return; }
          t.status = 'INCREASE';
          var s = nextSplit(balance, E, weights(E)), total = B0;
          E.forEach(function (p) {
            var fl = fields[p.index], Pb = big(p.P), e = s[p.index] > B0 ? ceilDiv(s[p.index], Pb) : B0;
            fl.share = Number(s[p.index]);
            p.eSum = (p.eSum || B0) + e;
            total += e * Pb;
            if (e === B0) return;
            fl.line = roles[p.index].line;
            if (exact) { var c0 = cur(p); fl.current = Number(c0); fl.write = Number(c0 + B100 * e); }
            else fl.add = Number(e);
          });
          t.balanceAfter = Number(balance - total);
          finish(); return;
        }
        t.status = 'OVER_WITHHELD';                                                                    // 20.5.4
        t.balanceAfter = Number(balance);
        if (!exact) { t.reason = 'SIMPLE_VIEW'; finish(); return; }
        var E2 = E.filter(function (p) { return cur(p) > B0; });
        if (!E2.length) { t.reason = 'NO_EXTRA_ON_FORM'; finish(); return; }
        // 20.5.4 steps 1 to 4 (Simple plan 17): the drop is recomputed by calling section 19 again, never subtracted.
        var xs = nextSplit(-balance, E2, weights(E2)), dropTotal = B0, cuts = {};
        E2.forEach(function (p) {
          var Pb = big(p.P), c0 = cur(p), cut = bmin(c0, B100 * floorDiv(xs[p.index], Pb)), D = B0;
          fields[p.index].share = Number(xs[p.index]);
          if (cut > B0) {
            var role = roles[p.index];
            D = readings(p, j, role).reduce(bmin) - readings(p, j, role, c0 - cut).reduce(bmin);
            if (D === B0) cut = B0;
          }
          cuts[p.index] = cut;
          dropTotal += D * Pb;
        });
        var after = T - floorDiv(C - dropTotal + B50, B100);                                         // C' >= 0
        if (after === balance) { t.reason = 'UNDER_A_DOLLAR'; finish(); return; }
        t.status = 'DECREASE';
        E2.forEach(function (p) {
          if (cuts[p.index] === B0) return;
          var fl = fields[p.index], c0 = cur(p);
          fl.line = roles[p.index].line; fl.current = Number(c0); fl.write = Number(c0 - cuts[p.index]);
        });
        t.balanceAfter = Number(after);
        finish();
      });
      return out;
    });

    // 20.5.8 large-extra warnings, per working person in spouse index order.
    onReturns.slice().sort().forEach(function (i) {
      var p = people[i];
      if (!p.working || !p.eSum || p.eSum <= B0) return;
      var r = layout.returns.findIndex(function (ppl) { return ppl.indexOf(i) >= 0; });
      // 22.6: a flat person's `ny` has no e_i and is not counted.
      var mine = HELPER_TAXES.filter(function (j) { return helperRole(p, j, H).kind !== null && !(j === 'ny' && p.flat); });
      var allExact = mine.every(function (j) { return returnsOut[r][j].route === 'EXACT'; });
      var xSum = mine.reduce(function (sum, j) { return sum + ((x[i] && x[i][j]) || B0); }, B0);
      if (allExact && p.eSum * B100 + xSum > p.g) warn(spouseTag(i) + ' extra withholding plus what is already withheld is more than each paycheck; an employer cannot withhold more than the pay, so pay the rest directly.');
      else if (p.eSum * B100 * B100 > big(HELPER_EXTRA_WARN_PERCENT) * p.g) warn(spouseTag(i) + ' extra withholding is more than half of each paycheck.');
    });

    // 20.5.6 headline.
    var taxes = [];
    returnsOut.forEach(function (ro) { HELPER_TAXES.forEach(function (j) { if (ro[j].status !== 'NOT_APPLICABLE') taxes.push(ro[j]); }); });
    var headline = { kind: 'INCOMPLETE', owe: 0, back: 0, after: null, afterBack: 0 };
    if (!taxes.some(function (t) { return t.status === 'NO_PLAN'; })) {
      var owe = B0, back = B0, refund = false;
      taxes.forEach(function (t) {
        var bal = big(t.balance);
        if (bal > B0) owe += bal; else back -= bal;
        if (-bal > big(t.tolerance)) refund = true;
      });
      headline.owe = Number(owe); headline.back = Number(back);
      headline.kind = owe > B0 ? 'OWE' : refund ? 'REFUND' : 'EVEN';
      if (!taxes.some(function (t) { return t.status === 'NEED_PAYCHECKS'; })) {
        var afterBack = B0;
        taxes.forEach(function (t) { var ba = big(t.balanceAfter); if (-ba > big(t.tolerance)) afterBack -= ba; });
        headline.after = afterBack === B0 ? 'EVEN' : 'REFUND';
        headline.afterBack = Number(afterBack);
      }
    }
    var persons = [0, 1].map(function (i) {
      var p = people[i];
      if (!p) return null;
      return { payChanged: !p.unchanged, paychecks: p.P, tableN: p.N };
    });
    return { returns: returnsOut, persons: persons, headline: headline, warnings: warnings };
  }

  function computeTaxes(input) { return computeTaxesWithLimit(input, ITERATION_LIMIT); }
  // Tests only: the loop limit of rule L7 injected; the public input contract is unchanged.
  function computeTaxesWithLimit(input, iterationLimit) {
    var res = computeCore(input, iterationLimit);
    var saving = 0, rerun = null;
    if (res._donations > 0) {
      var copy = JSON.parse(JSON.stringify(input));
      copy.donations = 0;
      rerun = computeCore(copy, iterationLimit);                               // rule L8: the loop rule on its own
      saving = rerun.values.total_tax - res.values.total_tax;
    }
    res.values.donation_savings = saving;
    if (res.returns) {
      res.returns.forEach(function (r, i) {
        r.values.donation_savings = rerun ? rerun.returns[i].values.total_tax - r.values.total_tax : 0;
      });
    }
    delete res._donations;
    // W-4 helper draft section 7: the helper runs once, after the donation rerun, on the final result.
    var helperPeople = res._helperPeople, year = res._year;
    delete res._helperPeople;
    delete res._year;
    var rawSpouses = input && input.spouses;
    var plan = planWithholding({
      year: year, filingStatus: res.filingStatus, home: res.home,
      people: helperPeople.map(function (c, i) {
        var raw = rawSpouses && rawSpouses[i];
        return { workState: c.workState, salary: c.salary, yonkersWorker: c.yonkersWorker,
                 paystub: raw && typeof raw === 'object' ? raw.paystub : undefined };
      }),
      withholdingPlan: input ? input.withholdingPlan : undefined,
      returns: res.returns ? res.returns.map(function (r) { return r.values; }) : [res.values]
    });
    if (plan) res.withholdingPlan = plan;
    // Spec 20.4: the plan for next year runs once, after section 16, on the final result.
    var nextPlan = planNextYear({
      year: year, filingStatus: res.filingStatus, home: res.home,
      people: helperPeople.map(function (c, i) {
        var raw = rawSpouses && rawSpouses[i];
        return { workState: c.workState, salary: c.salary, yonkersWorker: c.yonkersWorker, k401: c.k401,
                 healthPremiums: c.healthPremiums, healthFsa: c.healthFsa, hsa: c.hsa, dcfsa: c.dcfsa,
                 nextYear: raw && typeof raw === 'object' ? raw.nextYear : undefined };
      }),
      withholdingPlan: input ? input.withholdingPlan : undefined,
      returns: res.returns ? res.returns.map(function (r) { return r.values; }) : [res.values]
    });
    if (nextPlan) res.nextYearPlan = nextPlan;
    return res;
  }

  // ---------------------------------------------------------------------------
  // EMPLOYER WITHHOLDING PER PAYCHECK (docs/spec.md section 19). Exact integer cents
  // (BigInt inside, Number out). Inputs are clean integers (spec 19.2); nothing reads these yet (19.14).
  // ---------------------------------------------------------------------------
  function pcBig(x) { return BigInt(x); }
  function pcNum(x) { return Number(x); }
  // Spec 19.2 roundHalfUp(n, d) = floor((2n + d) / 2d), n >= 0, d > 0.
  function pcRound(n, d) { return (BigInt(2) * n + d) / (BigInt(2) * d); }
  function pcMax0(x) { return x > BigInt(0) ? x : BigInt(0); }
  // Last row whose lower edge is at most the amount (federal, New York, Yonkers nonresident), spec 19.2.
  function pcRowAtMost(rows, amount) {
    var hit = rows[0];
    for (var i = 1; i < rows.length; i++) if (pcBig(rows[i][0]) <= amount) hit = rows[i];
    return hit;
  }
  // Last row whose "Over" edge is below the amount (New Jersey), spec 19.2.
  function pcRowBelow(rows, amount) {
    var hit = rows[0];
    for (var i = 1; i < rows.length; i++) if (pcBig(rows[i][0]) < amount) hit = rows[i];
    return hit;
  }
  function pcParams(year) {
    var P = PARAMS[year] && PARAMS[year].paycheck;
    if (!P) throw new Error('No employer withholding figures for ' + year);
    return P;
  }
  // Yonkers nonresident and New Jersey take no year in spec 19.8, 19.9 ("the same for 2026 and 2027"):
  // an omitted year means the latest year that has paycheck figures.
  function pcLatestYear() {
    var ys = Object.keys(PARAMS).filter(function (y) { return PARAMS[y].paycheck; }).map(Number);
    return Math.max.apply(null, ys);
  }

  // Spec 19.3: withholding wages per tax from one paycheck's gross pay and pre-tax deductions.
  function paycheckWithholdingWages(g, k, h, f, s, d) {
    var fed = pcMax0(pcBig(g) - pcBig(k) - pcBig(h) - pcBig(f) - pcBig(s) - pcBig(d || 0));
    var nj = pcMax0(pcBig(g) - pcBig(k));
    return { fed: pcNum(fed), ny: pcNum(fed), nj: pcNum(nj) };
  }
  // Spec 19.3: a yearly amount spread over N paychecks, roundHalfUp(a, N).
  function paycheckShare(a, N) { return pcNum(pcRound(pcBig(a), pcBig(N))); }

  // Spec 19.4: Pub 15-T Worksheet 1A.
  function fedPaycheck(year, w, N, status, box, step3, step4a, step4b, step4c, roundToDollar) {
    var F = pcParams(year).fed, n = pcBig(N), H = BigInt(100);
    var line1e = pcBig(w) * n + pcBig(step4a || 0);
    var line1g = box ? BigInt(0) : pcBig(F.line1g[status]);
    var line1i = pcMax0(line1e - (pcBig(step4b || 0) + line1g));
    var row = pcRowAtMost(F.tables[status][box ? 'checkbox' : 'standard'], line1i);
    var G = pcBig(row[1]) * H + (line1i - pcBig(row[0])) * pcBig(row[2]);
    var X = pcMax0(G - pcBig(step3 || 0) * H) + pcBig(step4c || 0) * H * n;
    if (roundToDollar) return pcNum(pcRound(X, BigInt(10000) * n) * H);
    return pcNum(pcRound(X, H * n));
  }

  // Spec 19.5 steps 2, 3 and 5 (shared with the city, 19.6): Method 2 on net wages.
  function nyMethod2(v, N, tableB, tableC, lines, allowances) {
    var net = v - (pcBig(tableB[N]) + pcBig(allowances || 0) * pcBig(tableC[N]));
    if (net <= BigInt(0)) return { net: net, base: BigInt(0) };
    var row = pcRowAtMost(lines, net);
    return { net: net, base: pcBig(row[2]) + pcRound((net - pcBig(row[0])) * pcBig(row[1]), BigInt(10000)) };
  }
  // tableBStatus (spec 20.5.1, "higherSingle"): the Table B column of step 2 when it differs from `status`.
  function nysBaseBig(year, w, N, status, allowances, nyPercent, tableBStatus) {
    var S = pcParams(year).nys, n = pcBig(N), T10K = BigInt(10000);
    var pct = nyPercent === undefined || nyPercent === null ? T10K : pcBig(nyPercent);
    var v = pcRound(pcBig(w) * pct, T10K);
    var m2 = nyMethod2(v, N, S.tableB[tableBStatus || status], S.tableC, S.method2[status][N], allowances);
    var net = m2.net;
    if (net <= BigInt(0)) return BigInt(0);
    var T = pcBig(S.method3Threshold[status]);
    if (net >= pcBig(S.method3Start[status][N]) || net * n >= T) {
      var A = net * n > T ? net * n : T;
      var r = pcBig(pcRowAtMost(S.method3Rates, A)[1]);
      return pcRound(A * r, T10K * n);
    }
    return m2.base;
  }
  // Spec 19.5: New York State, NYS-50-T Methods 2 and 3.
  function nysPaycheck(year, w, N, status, allowances, line3, nyPercent) {
    var base = nysBaseBig(year, w, N, status, allowances, nyPercent);
    return { base: pcNum(base), total: pcNum(base + pcBig(line3 || 0)) };
  }
  // Spec 19.6: New York City, Method 2 only, no allocation.
  function nycPaycheck(year, w, N, status, allowances, line4) {
    var C = pcParams(year).nyc;
    var base = nyMethod2(pcBig(w), N, C.tableB[status], C.tableC, C.method2[N], allowances).base;
    return { base: pcNum(base), total: pcNum(base + pcBig(line4 || 0)) };
  }
  // Spec 19.7: Yonkers resident surcharge, 16.75% of the state amount rounded to the cent.
  function yonkersResidentPaycheck(year, w, N, status, allowances, line5) {
    var Y = pcParams(year).yonkers;
    var stateBase = nysBaseBig(year, w, N, status, allowances, 10000);
    var base = pcRound(stateBase * pcBig(Y.residentRate), BigInt(10000));
    return { stateBase: pcNum(stateBase), base: pcNum(base), total: pcNum(base + pcBig(line5 || 0)) };
  }
  // Spec 19.8: Yonkers nonresident earnings tax, Method 7. `year` is optional (not in the spec signature).
  function yonkersNonresidentPaycheck(w, N, yonkersPercent, year) {
    var Y = pcParams(year === undefined ? pcLatestYear() : year).yonkers, T10K = BigInt(10000);
    var pct = yonkersPercent === undefined || yonkersPercent === null ? T10K : pcBig(yonkersPercent);
    var v = pcRound(pcBig(w) * pct, T10K);
    var line = pcRowAtMost(Y.nonresidentLines[N], v);
    if (line[1] === null) return 0;
    return pcNum(pcRound((v - pcBig(line[1])) * pcBig(Y.nonresidentRate), BigInt(1000)));
  }
  // Spec 19.9: New Jersey percentage method. `year` is optional (not in the spec signature).
  function njPaycheck(w, N, rate, allowances, line5, year) {
    var J = pcParams(year === undefined ? pcLatestYear() : year).nj;
    var x = pcBig(w) - pcBig(allowances || 0) * pcBig(J.allowance[N]);
    var base = BigInt(0);
    if (x > BigInt(0)) {
      var row = pcRowBelow(J.rates[rate][N], x);
      base = pcBig(row[1]) + pcRound((x - pcBig(row[0])) * pcBig(row[2]), BigInt(1000));
    }
    return { base: pcNum(base), total: pcNum(base + pcBig(line5 || 0)) };
  }
  // Spec 19.10: New Jersey tax a New York employer takes out for a New Jersey resident.
  function njAtNewYorkEmployer(njBase, nysBase, nysTotal) {
    var nj = pcBig(njBase);
    if (pcBig(nysBase) >= nj) return 0;
    return pcNum(pcMax0(nj - pcBig(nysTotal)));
  }

  var api = {
    computeTaxes: computeTaxes,
    PARAMS: PARAMS,
    _internal: {
      roundHalfUp: roundHalfUp, fedTableTax: fedTableTax, fedTax: fedTax, fedTcw: fedTcw, qdcgtWorksheet: qdcgtWorksheet,
      saltLimit: saltLimit, careRatePoints: careRatePoints, eicTable: eicTable, eicWorksheetA: eicWorksheetA,
      nyTableTax: nyTableTax, nyLine38: nyLine38, nyHouseholdCredit: nyHouseholdCredit, nyIncomePct: nyIncomePct,
      nyItemized: nyItemized, nyCareDecimal: nyCareDecimal, nyCareLine10: nyCareLine10,
      njTax: njTax, njCojSchedule: njCojSchedule, njPropertyAndCoj: njPropertyAndCoj, tierLookup: tierLookup,
      statusParams: statusParams, STATUS_LAYOUT: STATUS_LAYOUT, HOME_LAYOUT: HOME_LAYOUT,
      esccCredit: esccCredit, nyCare2026: nyCare2026, it215Resident: it215Resident, it112r: it112r,
      yonkersSurchargeOf: yonkersSurchargeOf, yonkersEarnings: yonkersEarnings, nycTax: nycTax, nycEicRate: nycEicRate,
      nycElimination: nycElimination, nyCareTableLookup: nyCareTableLookup,
      computeTaxesWithLimit: computeTaxesWithLimit, ITERATION_LIMIT: ITERATION_LIMIT,
      planWithholding: planWithholding, HELPER_EXTRA_WARN_PERCENT: HELPER_EXTRA_WARN_PERCENT, reportCents: reportCents,
      fedPaycheck: fedPaycheck, nysPaycheck: nysPaycheck, nycPaycheck: nycPaycheck,
      yonkersResidentPaycheck: yonkersResidentPaycheck, yonkersNonresidentPaycheck: yonkersNonresidentPaycheck,
      njPaycheck: njPaycheck, njAtNewYorkEmployer: njAtNewYorkEmployer,
      paycheckWithholdingWages: paycheckWithholdingWages, paycheckShare: paycheckShare,
      planNextYear: planNextYear
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.TaxEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
