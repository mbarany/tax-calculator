# tax-calculator
[![license](https://img.shields.io/github/license/mbarany/tax-calculator.svg)](http://github.com/mbarany/tax-calculator/blob/main/LICENSE)

A single-page tax estimate for a married couple filing jointly who live in New Jersey, where each spouse works in
New York or New Jersey, or does not work. It covers tax years 2025 and 2026 and estimates federal income tax,
New York nonresident tax, New Jersey resident tax (with the credit for tax paid to New York) and payroll taxes.

Use it here: https://mbarany.github.io/tax-calculator/

This is an estimate, not tax advice and not a filed return.

Your numbers stay in your browser. Nothing is sent anywhere: the page is one self-contained HTML file with no
server, no analytics and no outside requests.

## Build

Needs Node.js (see `engines` in `package.json`). There are no dependencies to install.

    npm run build        # or: node build.js

This inlines `src/engine.js` (the tax rules) into `src/page.html` and writes `tax-calculator.html`, which you can open
straight from disk.

## Test

The tests also need Python 3 and, for the end-to-end test, Google Chrome.

    npm run test:fast    # hand-computed test vectors, reference implementation tests, UI tests
    npm run test:slow    # differential comparison and the end-to-end test in headless Chrome
    npm test             # both

## How accuracy is checked

- Two independent implementations: `src/engine.js` and a separate Python reference in `tests/reference/`.
  `tests/diff/run.js` generates tens of thousands of households from a fixed seed (bracket edges, grids and random
  draws) and requires both to agree on every output.
- Official-source audit: every rate, limit and table was checked against the published IRS, New York and New Jersey
  documents (`tests/audit/`).
- Outside calculators: results are compared with tools this project did not write, plus every row of the official tax
  tables (`tests/oracles/`).
- Hand-prepared returns: worked returns done line by line from the official forms before reading the engine.

The details and current results are in [docs/verification.md](docs/verification.md).

## Project layout

- `src/engine.js`: the tax rules, with no browser code.
- `src/page.html`: the page and its inputs.
- `build.js`: puts the two together into `tax-calculator.html`.
- `tests/`: the test suites above.
- `docs/`: research notes and how-to guides.
- `CLAUDE.md`: working notes for changing the project.

License
=======

    Copyright 2026 Michael Barany

    Licensed under the Apache License, Version 2.0 (the "License");
    you may not use this file except in compliance with the License.
    You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

    Unless required by applicable law or agreed to in writing, software
    distributed under the License is distributed on an "AS IS" BASIS,
    WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
    See the License for the specific language governing permissions and
    limitations under the License.
