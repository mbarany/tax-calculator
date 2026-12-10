#!/usr/bin/env node
// Inlines the engine into src/page.html, stamps the build date and commit, and writes tax-calculator.html. No dependencies.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = __dirname;
const TEMPLATE = path.join(ROOT, 'src', 'page.html');
const REAL_ENGINE = path.join(ROOT, 'src', 'engine.js');
const STUB_ENGINE = path.join(ROOT, 'src', 'engine.stub.js');
const OUT = path.join(ROOT, 'tax-calculator.html');
const PLACEHOLDER = '/*__ENGINE__*/';
const BUILD_PLACEHOLDER = '<!--__BUILD__-->';
const COMMIT_URL_BASE = 'https://github.com/mbarany/tax-calculator/commit/';
const SHORT_SHA_LENGTH = 7;
const SHA_PATTERN = /^[0-9a-f]{7,64}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function expectOnce(template, marker) {
  const occurrences = template.split(marker).length - 1;
  if (occurrences !== 1) throw new Error(`Expected exactly one ${marker} in page.html, found ${occurrences}`);
}

// Returns the lowercase sha, or throws: an override that is not plain hex never reaches the page.
function checkSha(value, source) {
  const sha = String(value).trim().toLowerCase();
  if (!SHA_PATTERN.test(sha)) throw new Error(`${source} must be 7 to 64 hex characters, got ${JSON.stringify(value)}`);
  return sha;
}

function checkDate(value, source) {
  const date = String(value).trim();
  const parsed = new Date(date + 'T00:00:00Z');
  if (!DATE_PATTERN.test(date) || isNaN(parsed) || parsed.toISOString().slice(0, 10) !== date) {
    throw new Error(`${source} must be a real date as YYYY-MM-DD, got ${JSON.stringify(value)}`);
  }
  return date;
}

function runGit(args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}

// Commit info for the page: BUILD_SHA, then GITHUB_SHA, then git. A missing git or a folder that is not a
// repository gives { sha: null } (a "local build"), never a failed build. Only git can see local changes.
function resolveStamp(env = process.env, git = runGit, now = new Date()) {
  const date = env.BUILD_DATE ? checkDate(env.BUILD_DATE, 'BUILD_DATE') : now.toISOString().slice(0, 10);
  if (env.BUILD_SHA) return { date, sha: checkSha(env.BUILD_SHA, 'BUILD_SHA'), dirty: false };
  if (env.GITHUB_SHA) return { date, sha: checkSha(env.GITHUB_SHA, 'GITHUB_SHA'), dirty: false };
  let head;
  try { head = git(['rev-parse', 'HEAD']).trim().toLowerCase(); } catch (e) { return { date, sha: null, dirty: false }; }
  if (!SHA_PATTERN.test(head)) return { date, sha: null, dirty: false };
  let dirty = false;
  try { dirty = git(['status', '--porcelain', '--untracked-files=no']).trim() !== ''; } catch (e) { dirty = false; }
  return { date, sha: head, dirty };
}

// The footer line. Values are checked again here so a caller that skips resolveStamp cannot insert markup.
function stampHtml({ date, sha, dirty }) {
  const safeDate = checkDate(date, 'build date');
  if (!sha) return `Built ${safeDate}, local build`;
  const full = checkSha(sha, 'build sha');
  const link = `<a href="${COMMIT_URL_BASE}${full}" id="build-commit">${full.slice(0, SHORT_SHA_LENGTH)}</a>`;
  return `Built ${safeDate} from ${link}${dirty ? ', with local changes' : ''}`;
}

// Returns the finished page as a string; build() writes it. Tests render variants without touching the output file.
function renderPage({ engine = process.env.ENGINE, stamp = resolveStamp() } = {}) {
  const usingStub = engine === 'stub' || !fs.existsSync(REAL_ENGINE);
  const enginePath = usingStub ? STUB_ENGINE : REAL_ENGINE;
  const template = fs.readFileSync(TEMPLATE, 'utf8');
  expectOnce(template, PLACEHOLDER);
  expectOnce(template, BUILD_PLACEHOLDER);

  // Keep a literal "</script" in the engine from closing the inline script tag.
  const engineSource = fs.readFileSync(enginePath, 'utf8').replace(/<\/script/gi, '<\\/script');
  // Give CommonJS-style engines a module object and expose whatever they export as globalThis.TaxEngine.
  const wrapped = [
    `/* Engine: ${usingStub ? 'STUB (src/engine.stub.js), not real tax math' : 'src/engine.js'} */`,
    '(function () {',
    'var module = { exports: {} }; var exports = module.exports;',
    engineSource,
    ';',
    'if (!globalThis.TaxEngine) {',
    '  var m = module.exports;',
    '  globalThis.TaxEngine = typeof m.computeTaxes === "function" ? m : (m.TaxEngine || m);',
    '}',
    '})();'
  ].join('\n');

  // The stamp goes in first, so the engine source can never be scanned for the build marker.
  const html = template.split(BUILD_PLACEHOLDER).join(stampHtml(stamp)).split(PLACEHOLDER).join(wrapped);
  return { html, usingStub, enginePath, stamp };
}

// ENGINE=stub forces the stub even when src/engine.js exists (e.g. before the real engine has new keys).
// BUILD_DATE (YYYY-MM-DD) and BUILD_SHA (hex) fix the stamp for tests and reproducible builds.
function build() {
  const r = renderPage();
  fs.writeFileSync(OUT, r.html);
  return { out: OUT, usingStub: r.usingStub, enginePath: r.enginePath, stamp: r.stamp };
}

if (require.main === module) {
  const r = build();
  const commit = r.stamp.sha ? r.stamp.sha.slice(0, SHORT_SHA_LENGTH) + (r.stamp.dirty ? ' with local changes' : '') : 'no commit';
  console.log(`Built ${r.out} with ${r.usingStub ? 'STUB engine' : 'real engine'} (${r.enginePath}), ${r.stamp.date}, ${commit}`);
}

module.exports = { build, renderPage, resolveStamp, stampHtml, COMMIT_URL_BASE, BUILD_PLACEHOLDER };
